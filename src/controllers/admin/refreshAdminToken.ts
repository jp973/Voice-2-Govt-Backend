import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../../config/config";
import AccessToken from "../../models/db/admin/accessToken";
import RefreshToken from "../../models/db/admin/refreshToken";
import Admin from "../../models/db/admin/admin";
import { SignOptions } from "jsonwebtoken";

const signOptions: SignOptions = { expiresIn: config.jwt.accessTtl as jwt.SignOptions["expiresIn"] };
function addDays(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

export const refreshAdminToken = async (req: Request, res: Response) => {
  const rToken = req.cookies?.refreshToken;
  if (!rToken) {
    return res.status(401).json({ success: false, message: "Refresh token missing" });
  }

  // check exists in DB
  const stored = await RefreshToken.findOne({ token: rToken, userType: "admin" });
  if (!stored) return res.status(403).json({ success: false, message: "Invalid refresh token" });

  try {
    const decoded = jwt.verify(rToken, config.jwt.refreshSecret) as { id: string; role: string };
    const admin = await Admin.findById(decoded.id);
    if (!admin) return res.status(403).json({ success: false, message: "Invalid refresh token" });

    const newAccess = jwt.sign({ id: admin._id, role: "admin" },config.jwt.accessSecret,signOptions);

    await AccessToken.deleteMany({ userId: admin._id, userType: "admin" });
    
    await AccessToken.create({
      userId: admin._id,
      userType: "admin",
      token: newAccess,
      expiresAt: addDays(1)
    });

    const secure = config.nodeEnv === "production";
    res.cookie("adminToken", newAccess, {
      httpOnly: true,
      secure,
      sameSite: "strict",
      maxAge: 24 * 60 * 60 * 1000
    });

    return res.status(200).json({
      success: true,
      message: "New admin access token issued successfully",
      accessToken: newAccess
    });
  } catch {
    return res.status(403).json({ success: false, message: "Invalid or expired refresh token" });
  }
};
