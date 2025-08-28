// src/middleware/passport.ts

import passport from "passport";
import { Strategy as BearerStrategy } from "passport-http-bearer";
import jwt from "jsonwebtoken";
import Admin from "../models/db/admin/admin";
import User from "../models/db/user/user";
import AccessToken from "../models/db/admin/accessToken";
import { config } from "../config/config";

const JWT_SECRET = config.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is not defined");
}

/**
 * Utility to create a bearer strategy for a given user type.
 */
function createBearerStrategy(
  userType: "admin" | "user",
  model: any,
  strategyName?: string
) {
  passport.use(
    strategyName || userType,
    new BearerStrategy(async (token, done) => {
      try {
        // Verify token
        const decoded = jwt.verify(token, JWT_SECRET) as { id: string };

        // Check if token exists in AccessToken collection
        const stored = await AccessToken.findOne({ token, userType });
        if (!stored) return done(null, false);

        // Find user by decoded id
        const user = await model.findById(decoded.id);
        if (!user) return done(null, false);

        // Add role to user object for downstream use
        const enrichedUser = {
          ...user.toObject(),
          role: userType,
          id: user._id,
        };

        return done(null, enrichedUser);
      } catch (err) {
        return done(null, false);
      }
    })
  );
}

// Register strategies
createBearerStrategy("admin", Admin);
createBearerStrategy("user", User, "user-bearer");

export default passport;
