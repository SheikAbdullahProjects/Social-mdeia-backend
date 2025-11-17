import pool from "../db.js";
import bcrypt from "bcryptjs";
import { generateToken } from "../lib/utils/generateToken.js";

export const signup = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters long" });
    }

    const [userExisting] = await pool.query(
      "SELECT * FROM users WHERE email = ? OR username = ?",
      [email, username]
    );
    if (userExisting.length > 0) {
      return res.status(400).json({ message: "User already exists" });
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const [result] = await pool.query(
      "INSERT INTO users (username, email, password) VALUES (?, ?, ?)",
      [username, email, hashedPassword]
    );
    generateToken(result.insertId, res);
    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: result.insertId,
        username,
        email,
      },
    });
  } catch (error) {
    res.status(500).json(error);
  }
};

export const login = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters long" });
    }
    const [userExisting] = await pool.query(
      "SELECT * FROM users WHERE username = ?",
      [username]
    );
    if (userExisting.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }
    const isMatch = await bcrypt.compare(password, userExisting[0].password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }
    generateToken(userExisting[0].id, res);
    res.status(200).json({
      message: "Login successful",
      user: {
        id: userExisting[0].id,
        username: userExisting[0].username,
        email: userExisting[0].email,
      },
    });
  } catch (error) {
    res.status(500).json(error);
  }
};

export const logout = (req, res) => {
  try {
    res.clearCookie("access_token", {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
    });

    return res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.error("Logout error:", error);
    return res.status(500).json(error);
  }
};

export const getMe = async (req, res) => {
  try {
    const userId = req.user.id;
    console.log(userId);
    const [user] = await pool.query("SELECT * FROM users WHERE id = ?", [
      userId,
    ]);

    if (user.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      message: "User retrieved successfully",
      user: user[0],
    });
  } catch (error) {
    res.status(500).json(error);
    console.log(error);
  }
};
