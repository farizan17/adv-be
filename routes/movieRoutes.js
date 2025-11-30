import express from "express";
import { verifyToken } from "../middleware/authMiddleware.js";
import * as movieController from "../controllers/movieController.js";

const router = express.Router();

router.get("/movies", verifyToken, movieController.getList);
router.get("/movie/:id", verifyToken, movieController.getById);
router.post("/movie", verifyToken, movieController.createMovie);
router.put("/movie/:id", verifyToken, movieController.updateMovie);
router.delete("/movie/:id", verifyToken, movieController.deleteMovie);

export default router;
