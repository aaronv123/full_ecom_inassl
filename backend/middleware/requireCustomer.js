export function requireCustomer(req, res, next) {
  if (req.user.role !== "Customer") {
    return res.status(403).json({ message: "Customer access is required." });
  }
  next();
}
