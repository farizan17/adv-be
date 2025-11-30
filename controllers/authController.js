// controllers/authController.js
import pool from "../database.js";
import bcrypt from "bcrypt";
import { v4 as uuidv4 } from "uuid";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: Number(process.env.MAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

async function sendMail(to, subject, html) {
  return transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.MAIL_USER,
    to,
    subject,
    html,
  });
}

export async function register(req, res) {
  try {
    const { fullname, username, email, password } = req.body;
    if (!fullname || !username || !email || !password)
      return res.status(400).json({ message: "All fields are required" });

    const [exists] = await pool.query(
      "SELECT id FROM users WHERE email = ? OR username = ?",
      [email, username]
    );
    if (exists.length > 0)
      return res
        .status(409)
        .json({ message: "Email or username already exists" });

    const hashed = await bcrypt.hash(password, 10);
    const verificationToken = uuidv4();

    // NOTE: use verification_token (matches your DB)
    const [result] = await pool.query(
      "INSERT INTO users (fullname, username, email, password, verification_token) VALUES (?, ?, ?, ?, ?)",
      [fullname, username, email, hashed, verificationToken]
    );

    const verifyLink = `${process.env.APP_BASE_URL}/verify-email?token=${verificationToken}`;
    const html = `<p>Hi ${fullname},</p><p>Click the link to verify your email:</p><p><a href="${verifyLink}">${verifyLink}</a></p>`;

    try {
      await sendMail(email, "Verify your email - MovieApp", html);
    } catch (mailErr) {
      console.error("Mail error:", mailErr.message);
      // return success status but with mail warning
      return res.status(201).json({
        message:
          "Register success. But failed to send verification email; contact admin.",
      });
    }

    return res.status(201).json({
      message:
        "Register success, please check your email for verification link",
    });
  } catch (err) {
    console.error("REGISTER ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
}

export async function verifyEmail(req, res) {
  try {
    const token = req.query.token;
    if (!token) return res.status(400).json({ message: "Token required" });

    const [rows] = await pool.query(
      "SELECT id FROM users WHERE verification_token = ?",
      [token]
    );
    if (rows.length === 0)
      return res.status(400).json({ message: "Invalid Verification Token" });

    await pool.query(
      "UPDATE users SET is_verified = 1, verification_token = NULL WHERE id = ?",
      [rows[0].id]
    );
    return res.status(200).json({ message: "Email Verified Successfully" });
  } catch (err) {
    console.error("VERIFY ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
}

export async function resendVerification(req, res) {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email required" });

    const [rows] = await pool.query(
      "SELECT id, fullname, is_verified FROM users WHERE email = ?",
      [email]
    );
    if (rows.length === 0)
      return res.status(404).json({ message: "User not found" });
    if (rows[0].is_verified)
      return res.status(400).json({ message: "Already verified" });

    const token = uuidv4();
    await pool.query("UPDATE users SET verification_token = ? WHERE id = ?", [
      token,
      rows[0].id,
    ]);

    const link = `${process.env.APP_BASE_URL}/verify-email?token=${token}`;
    try {
      await sendMail(
        email,
        "Resend verify - MovieApp",
        `<p>Click <a href="${link}">${link}</a></p>`
      );
    } catch (mailErr) {
      console.error("Resend mail error:", mailErr.message);
      return res
        .status(500)
        .json({ message: "Failed to send verification email" });
    }

    return res.status(200).json({ message: "Verification email resent" });
  } catch (err) {
    console.error("RESEND VERIFY ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: "Email & password required" });

    const [rows] = await pool.query(
      "SELECT id, fullname, password, is_verified FROM users WHERE email = ?",
      [email]
    );
    if (rows.length === 0)
      return res.status(401).json({ message: "Invalid email or password" });

    const user = rows[0];
    if (!user.is_verified)
      return res
        .status(401)
        .json({ message: "Please verify your email first" });

    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.status(401).json({ message: "Invalid email or password" });

    const payload = { userId: user.id, email };
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    return res.status(200).json({ message: "Login success", token });
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
}

export async function me(req, res) {
  try {
    const userId = req.user.userId;
    const [rows] = await pool.query(
      "SELECT id, fullname, username, email, is_verified, created_at FROM users WHERE id = ?",
      [userId]
    );
    if (rows.length === 0)
      return res.status(404).json({ message: "User not found" });
    return res.status(200).json(rows[0]);
  } catch (err) {
    console.error("GET /me ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
}

export async function patchMe(req, res) {
  try {
    const userId = req.user.userId;
    const allowed = ["fullname", "username"];
    const keys = Object.keys(req.body).filter((k) => allowed.includes(k));
    if (keys.length === 0)
      return res.status(400).json({ message: "No valid fields to update" });

    const setClause = keys.map((k) => `${k} = ?`).join(", ");
    const values = keys.map((k) => req.body[k]);
    values.push(userId);

    await pool.query(`UPDATE users SET ${setClause} WHERE id = ?`, values);
    const [rows] = await pool.query(
      "SELECT id, fullname, username, email, is_verified FROM users WHERE id = ?",
      [userId]
    );
    return res.status(200).json(rows[0]);
  } catch (err) {
    console.error("PATCH /me ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
}
