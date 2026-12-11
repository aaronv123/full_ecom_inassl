import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import nodemailer from "nodemailer";
import Customer from "../models/customers.js";
import Order from "../models/orders.js";
import Appointment from "../models/appointments.js";
import Product from "../models/products.js";
import Session from "../models/sessions.js";
import User from "../models/users.js";

const scryptAsync = promisify(scrypt);
const sessionDurationMs = 7 * 24 * 60 * 60 * 1000;
const passwordResetDurationMs = 30 * 60 * 1000;

function createMailTransporter() {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  const port = Number(process.env.SMTP_PORT || 587);
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !Number.isInteger(port)) {
    throw new Error("SMTP_HOST, SMTP_USER, SMTP_PASS, and a valid SMTP_PORT are required.");
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

export async function registerUser(req, res, next) {
  const { fullName, email, storeName, accountType, password } = req.body ?? {};

  if (
    typeof fullName !== "string" ||
    !fullName.trim() ||
    typeof email !== "string" ||
    !email.trim() ||
    !["customer", "seller"].includes(accountType) ||
    (accountType === "seller" &&
      (typeof storeName !== "string" || !storeName.trim())) ||
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128
  ) {
    return res.status(400).json({
      message: "Full name, email, account type, and a password of 8 to 128 characters are required. Sellers must provide a store name.",
    });
  }

  try {
    const passwordSalt = randomBytes(16).toString("hex");
    const passwordHash = (
      await scryptAsync(password, passwordSalt, 64)
    ).toString("hex");

    const user = await User.create({
      fullName,
      email,
      ...(accountType === "seller" ? { storeName } : {}),
      role: accountType === "seller" ? "Seller" : "Customer",
      passwordSalt,
      passwordHash,
    });

    res.status(201).json({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        storeName: user.storeName,
        avatarId: user.avatarId || "default",
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function signIn(req, res, next) {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Email and password are required." });
  }

  try {
    const user = await User.findOne({ email: email.trim().toLowerCase() })
      .select("+passwordSalt +passwordHash");
    if (!user) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }

    const submittedHash = Buffer.from(
      (await scryptAsync(password, user.passwordSalt, 64)).toString("hex"),
      "hex"
    );
    const storedHash = Buffer.from(user.passwordHash, "hex");
    if (
      submittedHash.length !== storedHash.length ||
      !timingSafeEqual(submittedHash, storedHash)
    ) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }

    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await Session.create({
      user: user._id,
      tokenHash,
      expiresAt: new Date(Date.now() + sessionDurationMs),
    });

    res.json({
      token,
      expiresIn: sessionDurationMs / 1000,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        storeName: user.storeName,
        avatarId: user.avatarId || "default",
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function requestPasswordReset(req, res, next) {
  const { email } = req.body ?? {};
  if (typeof email !== "string" || !email.trim()) {
    return res.status(400).json({ message: "Enter your email address." });
  }

  try {
    let transporter;
    try {
      transporter = createMailTransporter();
      await transporter.verify();
    } catch (error) {
      console.error("Password reset email service is unavailable:", error);
      return res.status(503).json({
        message: "Password reset email is not configured or is temporarily unavailable.",
      });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(202).json({
        message: "If an account exists for that email, a reset link will be sent.",
      });
    }

    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + passwordResetDurationMs);
    await User.updateOne(
      { _id: user._id },
      { $set: { passwordResetTokenHash: tokenHash, passwordResetExpiresAt: expiresAt } }
    );

    const resetUrl = new URL(
      "/reset-password",
      process.env.FRONTEND_URL || "http://localhost:5173"
    );
    resetUrl.searchParams.set("token", token);
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: user.email,
        subject: "Reset your Shopbyte password",
        text: `Use this link to reset your Shopbyte password. It expires in 30 minutes:\n\n${resetUrl.href}\n\nIf you did not request this, you can ignore this email.`,
        html: `<p>Use the link below to reset your Shopbyte password. It expires in 30 minutes.</p><p><a href="${resetUrl.href}">Reset your password</a></p><p>If you did not request this, you can ignore this email.</p>`,
      });
    } catch (error) {
      await User.updateOne(
        { _id: user._id, passwordResetTokenHash: tokenHash },
        { $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 } }
      );
      console.error("Could not send a Shopbyte password reset email:", error);
      return res.status(503).json({
        message: "Could not send a reset email right now. Please try again later.",
      });
    }

    res.status(202).json({
      message: "If an account exists for that email, a reset link will be sent.",
    });
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(req, res, next) {
  const { token, password } = req.body ?? {};
  if (
    typeof token !== "string" ||
    !token ||
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128
  ) {
    return res.status(400).json({
      message: "A reset link and a password of 8 to 128 characters are required.",
    });
  }

  try {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: new Date() },
    }).select("+passwordResetTokenHash +passwordResetExpiresAt");
    if (!user) {
      return res.status(400).json({
        message: "This reset link is invalid or has expired. Request a new one.",
      });
    }

    const passwordSalt = randomBytes(16).toString("hex");
    const passwordHash = (
      await scryptAsync(password, passwordSalt, 64)
    ).toString("hex");

    await Session.deleteMany({ user: user._id });
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: { $gt: new Date() },
      },
      {
        $set: { passwordSalt, passwordHash },
        $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 },
      },
      { new: true }
    );
    if (!updatedUser) {
      return res.status(400).json({
        message: "This reset link is invalid or has expired. Request a new one.",
      });
    }

    res.json({ message: "Password updated. You can now sign in with your new password." });
  } catch (error) {
    next(error);
  }
}

export async function signOut(req, res, next) {
  try {
    await Session.deleteOne({ _id: req.authSession._id });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

export function getCurrentUser(req, res) {
  res.json({
    id: req.user.id,
    fullName: req.user.fullName,
    email: req.user.email,
    storeName: req.user.storeName,
    serviceLocation: req.user.serviceLocation || "",
    avatarId: req.user.avatarId || "default",
    role: req.user.role,
  });
}

export async function updateProfile(req, res, next) {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const updates = {};

  if (req.user.role === "Customer" && body.storeName !== undefined) {
    return res.status(400).json({ message: "Customer accounts do not have a store name." });
  }
  if (req.user.role === "Customer" && body.serviceLocation !== undefined) {
    return res.status(400).json({ message: "Customer accounts do not have a service location." });
  }

  for (const field of ["fullName", "email", "storeName"]) {
    if (body[field] === undefined) continue;
    if (typeof body[field] !== "string" || !body[field].trim()) {
      return res.status(400).json({ message: `${field} must be a non-empty string.` });
    }
    updates[field] = body[field].trim();
  }

  if (body.serviceLocation !== undefined) {
    if (
      req.user.role === "Customer" ||
      typeof body.serviceLocation !== "string" ||
      body.serviceLocation.trim().length > 250
    ) {
      return res.status(400).json({
        message: "Service location must be a seller address of 250 characters or fewer.",
      });
    }
    updates.serviceLocation = body.serviceLocation.trim();
  }

  if (body.avatarId !== undefined) {
    const validAvatarIds = User.schema.path("avatarId").enumValues;
    if (typeof body.avatarId !== "string" || !validAvatarIds.includes(body.avatarId)) {
      return res.status(400).json({ message: "Choose a valid profile avatar." });
    }
    updates.avatarId = body.avatarId;
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: "Provide at least one profile field to update." });
  }

  try {
    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).select("fullName email storeName serviceLocation avatarId role");
    if (!user) return res.status(404).json({ message: "Account not found." });

    res.json({
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      storeName: user.storeName,
      serviceLocation: user.serviceLocation || "",
      avatarId: user.avatarId || "default",
      role: user.role,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteAccount(req, res, next) {
  const { password } = req.body ?? {};
  if (typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Enter your password to delete the account." });
  }

  try {
    const user = await User.findById(req.user._id).select("+passwordSalt +passwordHash");
    if (!user) return res.status(404).json({ message: "Account not found." });

    const submittedHash = Buffer.from(
      (await scryptAsync(password, user.passwordSalt, 64)).toString("hex"),
      "hex"
    );
    const storedHash = Buffer.from(user.passwordHash, "hex");
    if (
      submittedHash.length !== storedHash.length ||
      !timingSafeEqual(submittedHash, storedHash)
    ) {
      return res.status(403).json({ message: "Password is incorrect." });
    }

    const buyerOrders = await Order.find({
      buyer: user._id,
      inventoryReserved: true,
    }).select("items");

    const restoreLines = buyerOrders.flatMap((order) =>
      (order.items || []).map((item) => ({
        product: item.product,
        quantity: item.quantity,
      }))
    );
    if (restoreLines.length) {
      const restoreResults = await Promise.all(
        restoreLines.map(({ product, quantity }) =>
          Product.updateOne({ _id: product }, { $inc: { stock: quantity } })
        )
      );
      if (restoreResults.some((result) => result.matchedCount !== 1)) {
        return res.status(409).json({
          message: "Could not restore inventory before deleting the account.",
        });
      }
    }

    await Promise.all([
      Appointment.deleteMany({ $or: [{ customer: user._id }, { seller: user._id }] }),
      Order.deleteMany({ $or: [{ owner: user._id }, { buyer: user._id }] }),
    ]);
    await Product.deleteMany({ owner: user._id });
    await Customer.deleteMany({ owner: user._id });
    await Session.deleteMany({ user: user._id });
    await User.deleteOne({ _id: user._id });

    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
