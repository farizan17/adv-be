// middleware/authMiddleware.js
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

export function verifyToken(req, res, next) {
  try {
    const authHeader =
      req.headers.authorization || req.headers.Authorization || "";
    if (!authHeader)
      return res.status(401).json({ message: "Token not provided" });

    const parts = authHeader.split(" ").filter(Boolean);
    let token;
    if (parts.length === 1) token = parts[0];
    else if (parts.length === 2 && /^Bearer$/i.test(parts[0])) token = parts[1];
    else return res.status(401).json({ message: "Invalid token format" });

    if (!token)
      return res.status(401).json({ message: "Invalid token format" });

    const secret = process.env.JWT_SECRET;
    if (!secret)
      return res.status(500).json({ message: "Server configuration error" });

    try {
      const decoded = jwt.verify(token, secret);
      req.user = decoded;
      return next();
    } catch (err) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
  } catch (err) {
    console.error("AUTH MIDDLEWARE ERROR:", err);
    return res.status(500).json({ message: "Server error in auth middleware" });
  }
}
