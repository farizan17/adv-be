// routes/uploadRoutes.js
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { verifyToken } from "../middleware/authMiddleware.js";
import pool from "../database.js";

const router = express.Router();

// ensure uploads folder exists
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

// multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, name);
  },
});

const upload = multer({ storage });

// POST /api/upload
// - expects form-data: key "file" (file), optional "movieId" (text)
router.post("/upload", verifyToken, upload.single("file"), async (req, res) => {
  try {
    // multer will set req.file
    if (!req.file) return res.status(400).json({ message: "file is required" });

    const filename = req.file.filename;
    const movieId = req.body.movieId ? Number(req.body.movieId) : null;

    // if movieId provided, update movies.poster
    if (movieId && Number.isInteger(movieId)) {
      await pool.query("UPDATE movies SET poster = ? WHERE id_movie = ?", [
        filename,
        movieId,
      ]);
    }

    return res.status(201).json({
      message: "File uploaded",
      file: {
        filename,
        url: `${process.env.APP_BASE_URL || ""}/uploads/${filename}`,
        movieId: movieId || null,
      },
    });
  } catch (err) {
    console.error("UPLOAD ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

export default router;
