import pool from "../db.js";
import jwt from "jsonwebtoken";

export const protectRoute = async (req, res, next) => {
  try {
    const token = req.cookies.access_token;
    if (!token) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded) {
      res.status(401).json({ message: "Unauthorized : Invalid token" });
    }
    const [user] = await pool.query("SELECT * FROM users WHERE id = ?", [
      decoded.id,
    ]);
    if (user.length === 0) {
      res.status(404).json({ detail: "user not found" });
    }
    req.user = user[0];
    next();
  } catch (error) {
    res.status(500).json({ detail: "Internal Server error" });
    console.log(error);
  }
};
