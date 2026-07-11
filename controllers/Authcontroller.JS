import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { sendOtpEmail, generateOtp } from "../utils/sandemail.js";

const OTP_EXPIRY_MINUTES = 10;

// @route POST /api/auth/signup
// User ka info seedha save ho jata hai, koi OTP nahi lagta signup par
export const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Sab fields zaroori hain" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(409)
        .json({ message: "Ye email pehle se registered hai" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      isVerified: true, // signup par hi verified — OTP login ke waqt lagega
    });

    res.status(201).json({
      message: "Signup ho gaya! Ab login karein.",
      userId: user._id,
    });
  } catch (err) {
    console.error("Signup error:", err.message);
    res.status(500).json({ message: "Server error, dobara try karein" });
  }
};

// @route POST /api/auth/login
// Step 1: email + password check hota hai, sahi hone par OTP email bheja jata hai
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email aur password zaroori hain" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "Ghalat email ya password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Ghalat email ya password" });
    }

    // Password sahi hai — ab OTP generate karke bhejte hain
    const otp = generateOtp();
    user.otp = otp;
    user.otpExpiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
    await user.save();

    await sendOtpEmail(email, otp);

    res.status(200).json({
      message:
        "OTP aapke email par bhej diya gaya hai. Login complete karne ke liye verify karein.",
      email: user.email,
    });
  } catch (err) {
    console.error("Login error:", err.message);
    res.status(500).json({ message: "Server error, dobara try karein" });
  }
};

// @route POST /api/auth/verify-login-otp
// Step 2: OTP verify hone par asal login complete hota hai aur token milta hai
export const verifyLoginOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User nahi mila" });
    }

    const submittedOtp = String(otp || "").trim();
    const storedOtp = String(user.otp || "").trim();

    if (!user.otp || storedOtp !== submittedOtp) {
      return res.status(400).json({ message: "Ghalat OTP" });
    }

    if (user.otpExpiry < new Date()) {
      return res
        .status(400)
        .json({ message: "OTP expire ho chuka hai, naya mangwayein" });
    }

    // OTP sahi hai — clear kar dein aur token de dein
    user.otp = null;
    user.otpExpiry = null;
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.status(200).json({
      message: "Login successful",
      token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error("Verify login OTP error:", err.message);
    res.status(500).json({ message: "Server error, dobara try karein" });
  }
};

// @route POST /api/auth/resend-otp
// Login OTP dubara bhejne ke liye
export const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User nahi mila" });
    }

    const otp = generateOtp();
    user.otp = otp;
    user.otpExpiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
    await user.save();

    await sendOtpEmail(email, otp);

    res.status(200).json({ message: "Naya OTP bhej diya gaya hai" });
  } catch (err) {
    console.error("Resend OTP error:", err.message);
    res.status(500).json({ message: "Server error, dobara try karein" });
  }
};
