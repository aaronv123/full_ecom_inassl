import { createHash } from "node:crypto";
import Session from "../models/sessions.js";

export async function requireAuth(req, res, next) {
  const authorization = req.get("authorization");
  const [scheme, token] = authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Sign in is required." });
  }

  try {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const session = await Session.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    }).populate("user", "fullName email storeName serviceLocation avatarId role");

    if (!session || !session.user) {
      return res.status(401).json({ message: "Your session is invalid or has expired." });
    }

    req.user = session.user;
    req.authSession = session;
    next();
  } catch (error) {
    next(error);
  }
}
