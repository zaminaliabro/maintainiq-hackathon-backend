import jwt from "jsonwebtoken";
import User from "../models/user.js";

// Token verify karke req.user set karta hai
export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : null;

    if (!token) {
      return res.status(401).json({ message: "Login required" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select(
      "-password -otp -otpExpiry",
    );

    if (!user) {
      return res
        .status(401)
        .json({ message: "User nahi mila, dobara login karein" });
    }

    req.user = user;
    next();
  } catch (err) {
    return res
      .status(401)
      .json({ message: "Session expire ho chuki hai, dobara login karein" });
  }
};

// Sirf diye gaye roles ko route access dega. Server-side enforcement (4.1)
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: "Is action ki ijazat nahi hai" });
    }
    next();
  };
};
