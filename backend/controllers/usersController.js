import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import Customer from "../models/customers.js";
import Order from "../models/orders.js";
import Product from "../models/products.js";
import Session from "../models/sessions.js";
import User from "../models/users.js";

const scryptAsync = promisify(scrypt);
const sessionDurationMs = 7 * 24 * 60 * 60 * 1000;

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
        role: user.role,
      },
    });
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
    role: req.user.role,
  });
}

export async function updateProfile(req, res, next) {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const updates = {};

  if (req.user.role === "Customer" && body.storeName !== undefined) {
    return res.status(400).json({ message: "Customer accounts do not have a store name." });
  }

  for (const field of ["fullName", "email", "storeName"]) {
    if (body[field] === undefined) continue;
    if (typeof body[field] !== "string" || !body[field].trim()) {
      return res.status(400).json({ message: `${field} must be a non-empty string.` });
    }
    updates[field] = body[field].trim();
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: "Provide at least one profile field to update." });
  }

  try {
    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).select("fullName email storeName role");
    if (!user) return res.status(404).json({ message: "Account not found." });

    res.json({
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      storeName: user.storeName,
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

    await Order.deleteMany({ $or: [{ owner: user._id }, { buyer: user._id }] });
    await Product.deleteMany({ owner: user._id });
    await Customer.deleteMany({ owner: user._id });
    await Session.deleteMany({ user: user._id });
    await User.deleteOne({ _id: user._id });

    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
