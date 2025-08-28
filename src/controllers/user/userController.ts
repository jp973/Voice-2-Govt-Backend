import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "../../models/db/user/user";
import OtpToken from "../../models/db/user/otpToken";
import AccessToken from "../../models/db/admin/accessToken";
import RefreshToken from "../../models/db/admin/refreshToken";
import { sendOtpEmail } from "../../services/Email/nodeMailer";
import { config } from "../../config/config";
import { parseStandardQueryParams, buildSearchFilterQuery, getPagination, buildProjection } from "../../generic/utils";

// ---------------- CREATE USER ----------------
export const createUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { aadhaarNumber, email, dateOfBirth, panchayatId } = req.body;

    // Validate PanchayatId
    if (!mongoose.Types.ObjectId.isValid(panchayatId)) {
      req.apiResponse = { success: false, statusCode: 400, message: "Invalid Panchayat ID" };
      return next();
    }

    // Parse date if in DD-MM-YYYY
    if (dateOfBirth && /^\d{2}-\d{2}-\d{4}$/.test(dateOfBirth)) {
      const [day, month, year] = dateOfBirth.split("-");
      req.body.dateOfBirth = new Date(`${year}-${month}-${day}`);
    }

    const existing = await User.findOne({ $or: [{ aadhaarNumber }, { email }] });
    if (existing) {
      req.apiResponse = {
        success: false,
        statusCode: 409,
        message: "Aadhaar or Email already exists",
      };
      return next();
    }

    const user = await User.create(req.body);

    req.apiResponse = {
      success: true,
      statusCode: 201,
      message: "User created successfully",
      data: user,
    };
    return next();
  } catch (error: any) {
    console.error("[CREATE USER ERROR]", error);
    req.apiResponse = {
      success: false,
      statusCode: 500,
      message: "Internal server error",
      error,
    };
    next();
  }
};

// ---------------- GET OTP ----------------
export const getOtp = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { aadhaarNumber } = req.body;

    if (!aadhaarNumber) {
      req.apiResponse = { success: false, statusCode: 400, message: "Aadhaar number is required" };
      return next();
    }

    const user = await User.findOne({ aadhaarNumber }).populate("panchayatId", "name");
    if (!user) {
      req.apiResponse = { success: false, statusCode: 404, message: "Aadhaar not found" };
      return next();
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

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
      data: { panchayat: user.panchayatId },
    };
    return next();
  } catch (error) {
    console.error("[GET OTP ERROR]", error);
    next(error);
  }
};

// ---------------- VERIFY OTP (Login) ----------------
export const verifyOtp = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { aadhaarNumber, otp } = req.body;

    if (!aadhaarNumber || !otp) {
      req.apiResponse = { success: false, statusCode: 400, message: "Aadhaar and OTP required" };
      return next();
    }

    const user = await User.findOne({ aadhaarNumber });
    if (!user) {
      req.apiResponse = { success: false, statusCode: 404, message: "User not found" };
      return next();
    }

    const otpEntry = await OtpToken.findOne({ email: user.email, otp });
    if (!otpEntry || otpEntry.expiresAt < new Date()) {
      req.apiResponse = { success: false, statusCode: 400, message: "Invalid or expired OTP" };
      return next();
    }

    // Generate tokens
    const accessToken = jwt.sign({ id: user._id, role: "user" }, config.JWT_SECRET, { expiresIn: "1d" });
    const refreshToken = jwt.sign({ id: user._id }, config.JWT_REFRESH_SECRET, { expiresIn: "30d" });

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

    res
      .cookie("userToken", accessToken, { httpOnly: true, secure: config.nodeEnv === "production", maxAge: 24 * 60 * 60 * 1000 })
      .cookie("refreshToken", refreshToken, { httpOnly: true, secure: config.nodeEnv === "production", maxAge: 30 * 24 * 60 * 60 * 1000 });

    req.apiResponse = {
      success: true,
      statusCode: 200,
      message: "Login successful",
      data: { accessToken, refreshToken, userId: user._id },
    };
    return next();
  } catch (error) {
    console.error("[VERIFY OTP ERROR]", error);
    next(error);
  }
};

// // ---------------- GET ALL USERS ----------------

export const getAllUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Parse query safely
    const userId = req.query.userId as string | undefined;

    let filter: Record<string, any> = {};
    let projection: Record<string, 0 | 1> = {};

    if (req.query.filter) {
      try {
        filter = JSON.parse(req.query.filter as string);
      } catch {
        filter = {};
      }
    }

    if (req.query.projection) {
      try {
        projection = JSON.parse(req.query.projection as string);
      } catch {
        projection = {};
      }
    }

    // 🔎 If userId provided -> single user fetch
    if (userId) {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        req.apiResponse = { success: false, statusCode: 400, message: "Invalid userId" };
        return next();
      }
      const { projection: singleProjection } = buildProjection(projection);
      const user = await User.findById(userId).select(singleProjection);
      req.apiResponse = {
        success: true,
        statusCode: 200,
        message: user ? "User retrieved successfully" : "User not found",
        data: user || {},
      };
      return next();
    }

    // 📖 Handle pagination + search from query params
    const { page, limit, searchTerm, searchFields } = parseStandardQueryParams(req.query);
    const searchFilter =
      searchTerm && searchFields?.length
        ? buildSearchFilterQuery(searchFields, searchTerm)
        : {};
    const query = { ...filter, ...searchFilter };
    const { projection: mongoProjection } = buildProjection(projection);

    let dbQuery = User.find(query).select(mongoProjection);
    if (typeof page === "number" && typeof limit === "number") {
      const pagination = getPagination(page, limit);
      dbQuery = dbQuery.skip(pagination.skip).limit(pagination.limit);
    }

    const totalCount = await User.countDocuments(query);
    const users = await dbQuery;

    req.apiResponse = {
      success: true,
      statusCode: 200,
      message: "Users retrieved successfully",
      data: { totalCount, users },
    };
    next();
  } catch (error) {
    console.error("[GET USERS ERROR]", error);
    next(error);
  }
};


// ---------------- UPDATE USER ----------------
export const updateUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      req.apiResponse = { success: false, statusCode: 400, message: "Invalid user ID" };
      return next();
    }

    const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!user) {
      req.apiResponse = { success: false, statusCode: 404, message: "User not found" };
      return next();
    }

    req.apiResponse = { success: true, statusCode: 200, message: "User updated successfully", data: user };
    next();
  } catch (error) {
    console.error("[UPDATE USER ERROR]", error);
    next(error);
  }
};

// ---------------- DELETE USER ----------------
export const deleteUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      req.apiResponse = { success: false, statusCode: 400, message: "Invalid user ID" };
      return next();
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      req.apiResponse = { success: false, statusCode: 404, message: "User not found" };
      return next();
    }

    req.apiResponse = { success: true, statusCode: 200, message: "User deleted successfully" };
    next();
  } catch (error) {
    console.error("[DELETE USER ERROR]", error);
    next(error);
  }
};
