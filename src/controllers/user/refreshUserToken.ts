import { Request, Response } from "express";
import jwt, { SignOptions } from "jsonwebtoken";
import { config } from "../../config/config";
import AccessToken from "../../models/db/admin/accessToken";   // shared collection
import RefreshToken from "../../models/db/admin/refreshToken"; // shared collection
import User from "../../models/db/user/user"; // <-- use user model

const signOptions: SignOptions = { expiresIn: config.jwt.accessTtl as jwt.SignOptions["expiresIn"] };

function addDays(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

export const refreshUserToken = async (req: Request, res: Response) => {
  const rToken = req.cookies?.refreshToken; // same cookie name if you use one global cookie
  if (!rToken) {
    return res.status(401).json({ success: false, message: "Refresh token missing" });
  }

  // check exists in DB
  const stored = await RefreshToken.findOne({ token: rToken, userType: "user" });
  if (!stored) return res.status(403).json({ success: false, message: "Invalid refresh token" });

  try {
    const decoded = jwt.verify(rToken, config.jwt.refreshSecret) as { id: string; role: string };
    const user = await User.findById(decoded.id);
    if (!user) return res.status(403).json({ success: false, message: "Invalid refresh token" });

    const newAccess = jwt.sign(
      { id: user._id, role: "user" },
      config.jwt.accessSecret,
      signOptions
    );

    // clear previous access tokens for this user
    await AccessToken.deleteMany({ userId: user._id, userType: "user" });

    await AccessToken.create({
      userId: user._id,
      userType: "user",
      token: newAccess,
      expiresAt: addDays(1)
    });

    const secure = config.nodeEnv === "production";
    res.cookie("userToken", newAccess, {
      httpOnly: true,
      secure,
      sameSite: "strict",
      maxAge: 24 * 60 * 60 * 1000
    });

    return res.status(200).json({
      success: true,
      message: "New user access token issued successfully",
      accessToken: newAccess
    });
  } catch {
    return res.status(403).json({ success: false, message: "Invalid or expired refresh token" });
  }
};
