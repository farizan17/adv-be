import express from "express";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();

import authRoutes from "./routes/authRoutes.js";
import movieRoutes from "./routes/movieRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";

const app = express();
const PORT = process.env.PORT || 3000;

// middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// serve uploads statically
app.use("/uploads", express.static("uploads"));

// routes
app.use("/api/auth", authRoutes);
app.use("/api", movieRoutes); // /api/movies, /api/movie, protected
app.use("/api", uploadRoutes); // /api/upload

app.get("/", (req, res) => res.json({ message: "Server running" }));

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
