// routes/authRoutes.js
import express from "express";
import * as authController from "../controllers/authController.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", authController.register);
router.get("/verify-email", authController.verifyEmail);
router.post("/resend-verification", authController.resendVerification);
router.post("/login", authController.login);

// profile endpoints
router.get("/me", verifyToken, authController.me);
router.patch("/me", verifyToken, authController.patchMe);

export default router;
