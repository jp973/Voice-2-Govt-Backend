import { Request, Response, NextFunction } from "express";
import { config } from "../../config/config";
import User from "../../models/db/user/user";
import AccessToken from "../../models/db/admin/accessToken";
import RefreshToken from "../../models/db/admin/refreshToken";
import OtpToken from "../../models/db/user/otpToken";
import { sendOtpEmail } from "../../services/Email/nodeMailer";
import { logger } from "../../utils/logger";
import jwt, { SignOptions } from "jsonwebtoken";

const options: SignOptions = { expiresIn: config.jwt.accessTtl as jwt.SignOptions["expiresIn"] };
const refreshOptions: SignOptions = { expiresIn: config.jwt.refreshTtl as jwt.SignOptions["expiresIn"] };

// ------------------ STEP 1: GET OTP ------------------
export const getOtpForLogin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { aadhaarNumber } = req.body;

    if (!aadhaarNumber) {
      req.apiResponse = { success: false, statusCode: 400, message: "Aadhaar number is required" };
      return next();
    }

    const user = await User.findOne({ aadhaarNumber });
    if (!user) {
      req.apiResponse = { success: false, statusCode: 404, message: "Aadhaar not found" };
      return next();
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min expiry

    await OtpToken.findOneAndUpdate(
      { email: user.email },
      { email: user.email, otp, expiresAt },
      { upsert: true, new: true }
    );

    await sendOtpEmail(user.email, otp);

    req.apiResponse = {
      success: true,
      statusCode: 200,
      message: "OTP sent successfully",
      data: {
        aadhaarNumber: user.aadhaarNumber,
        panchayatId: user.panchayatId,
        email: user.email,
      },
    };
    return next();
  } catch (error) {
    logger.error("Error in getOtpForLogin:", error);
    next(error);
  }
};

// ------------------ STEP 2: VERIFY OTP & LOGIN ------------------
export const userLoginWithOtp = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { aadhaarNumber, otp } = req.body;

    if (!aadhaarNumber || !otp) {
      req.apiResponse = {
        success: false,
        statusCode: 400,
        message: "Aadhaar number and OTP are required",
      };
      return next();
    }

    const user = await User.findOne({ aadhaarNumber });
    if (!user) {
      req.apiResponse = { success: false, statusCode: 404, message: "User not found" };
      return next();
    }

    const otpEntry = await OtpToken.findOne({ email: user.email, otp });
    if (!otpEntry) {
      req.apiResponse = { success: false, statusCode: 400, message: "Invalid or expired OTP" };
      return next();
    }

    if (otpEntry.expiresAt < new Date()) {
      req.apiResponse = { success: false, statusCode: 400, message: "OTP has expired" };
      return next();
    }

    const accessToken = jwt.sign({ id: user._id, role: "user" },config.jwt.accessSecret,options);
    const refreshToken = jwt.sign({ id: user._id, role: "user" },config.jwt.refreshSecret,refreshOptions);


    const accessExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const refreshExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await AccessToken.deleteOne({ userId: user._id, userType: "user" });
    await RefreshToken.deleteOne({ userId: user._id, userType: "user" });

    await AccessToken.create({
      userId: user._id,
      userType: "user",
      userName: user.name,
      token: accessToken,
      expiresAt: accessExpiresAt,
    });

    await RefreshToken.create({
      userId: user._id,
      userType: "user",
      userName: user.name,
      token: refreshToken,
      expiresAt: refreshExpiresAt,
    });

    // Remove OTP after successful login
    await OtpToken.deleteOne({ email: user.email });

    // 🍪 Set cookies
    res
      .cookie("userToken", accessToken, {
        httpOnly: true,
        secure: config.nodeEnv === "production",
        maxAge: 24 * 60 * 60 * 1000,
        sameSite: "strict",
      })
      .cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: config.nodeEnv === "production",
        maxAge: 30 * 24 * 60 * 60 * 1000,
        sameSite: "strict",
      });

    req.apiResponse = {
      success: true,
      statusCode: 200,
      message: "User login successful",
      data: {
        accessToken,
        refreshToken,
        userId: user._id,
        panchayatId: user.panchayatId,
      },
    };
    return next();
  } catch (error) {
    logger.error("Error in userLoginWithOtp:", error);
    next(error);
  }
};

// ------------------ LOGOUT ------------------
export const userLogout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const accessToken = req.cookies.userToken;
    const refreshToken = req.cookies.refreshToken;

    if (!accessToken || !refreshToken) {
      req.apiResponse = { success: false, statusCode: 401, message: "Tokens missing" };
      return next();
    }

    await AccessToken.deleteOne({ token: accessToken, userType: "user" });
    await RefreshToken.deleteOne({ token: refreshToken, userType: "user" });

    res.clearCookie("userToken", { httpOnly: true, secure: config.nodeEnv === "production", sameSite: "strict" });
    res.clearCookie("refreshToken", { httpOnly: true, secure: config.nodeEnv === "production", sameSite: "strict" });

    req.apiResponse = { success: true, statusCode: 200, message: "User logged out successfully" };
    return next();
  } catch (error) {
    logger.error("Error in userLogout:", error);
    next(error);
  }
};
