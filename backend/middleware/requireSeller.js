export function requireSeller(req, res, next) {
  if (!["Seller", "Store administrator"].includes(req.user.role)) {
    return res.status(403).json({ message: "Seller access is required." });
  }
  next();
}
