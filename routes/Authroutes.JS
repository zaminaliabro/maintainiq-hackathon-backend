import express from "express";
import {
  signup,
  login,
  verifyLoginOtp,
  resendOtp,
} from "../controllers/authController.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/verify-login-otp", verifyLoginOtp);
router.post("/resend-otp", resendOtp);

export default router;
