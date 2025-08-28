import { Request, Response } from "express";
import bcrypt from "bcryptjs";
//import jwt from "jsonwebtoken";
import { config } from "../../config/config";
import Admin from "../../models/db/admin/admin";
import AccessToken from "../../models/db/admin/accessToken";
import RefreshToken from "../../models/db/admin/refreshToken";
import jwt, { SignOptions } from "jsonwebtoken";

const options: SignOptions = { expiresIn: config.jwt.accessTtl as jwt.SignOptions["expiresIn"] };
const refreshOptions: SignOptions = { expiresIn: config.jwt.refreshTtl as jwt.SignOptions["expiresIn"] };

function addDays(days: number) {
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

export const adminLogin = async (req: Request, res: Response) => {
    const { email, password } = req.body as { email?: string; password?: string };

    if (!email || !password) {
        return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const admin = await Admin.findOne({ email });
    if (!admin) {
        return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    const ok = await bcrypt.compare(password, admin.password);
    if (!ok) {
        return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

  
    const accessToken = jwt.sign({ id: admin._id, role: "admin" },config.jwt.accessSecret,options);
    const refreshToken = jwt.sign({ id: admin._id, role: "admin" },config.jwt.refreshSecret,refreshOptions);

    // store/rotate in DB
    await AccessToken.deleteMany({ userId: admin._id, userType: "admin" });
    await RefreshToken.deleteMany({ userId: admin._id, userType: "admin" });

    await AccessToken.create({
        userId: admin._id,
        userType: "admin",
        token: accessToken,
        expiresAt: addDays(1)
    });

    await RefreshToken.create({
        userId: admin._id,
        userType: "admin",
        token: refreshToken,
        expiresAt: addDays(30)
    });

    // cookies
    const secure = config.nodeEnv === "development";
    res.cookie("adminToken", accessToken, {
        httpOnly: true,
        secure,
        sameSite: "strict",
        maxAge: 24 * 60 * 60 * 1000
    });
    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure,
        sameSite: "strict",
        maxAge: 30 * 24 * 60 * 60 * 1000
    });

    return res.status(200).json({
        success: true,
        message: "Admin login successful",
        data: { adminId: admin._id, accessToken, refreshToken }
    });
};

export const adminLogout = async (req: Request, res: Response) => {
    const accessToken = req.cookies?.adminToken;
    const refreshToken = req.cookies?.refreshToken;

    if (!accessToken || !refreshToken) {
        return res.status(401).json({ success: false, message: "Tokens missing" });
    }

    await AccessToken.deleteOne({ token: accessToken });
    await RefreshToken.deleteOne({ token: refreshToken });

    const secure = config.nodeEnv === "production";
    res.clearCookie("adminToken", { httpOnly: true, secure, sameSite: "strict" });
    res.clearCookie("refreshToken", { httpOnly: true, secure, sameSite: "strict" });

    return res.status(200).json({ success: true, message: "Admin logged out successfully" });
};
