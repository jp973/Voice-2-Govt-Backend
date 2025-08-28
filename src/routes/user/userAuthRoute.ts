import { Router } from "express";
import { getOtpForLogin, userLoginWithOtp, userLogout } from "../../controllers/user/userAuth";
import { entryLogger } from "../../middleware/entrypoint";
import { exitLogger } from "../../middleware/exitpoint";
import passport from "../../middleware/passport";
import { refreshUserToken } from "../../controllers/user/refreshUserToken";

export const authenticateUser = passport.authenticate("user-bearer", { session: false });

const router = Router();

/**
 * @swagger
 * tags:
 *   name: UserAuth
 *   description: User authentication via Aadhaar & OTP
 */

/**
 * @swagger
 * /api/user/get-otp:
 *   post:
 *     summary: Request OTP using Aadhaar
 *     tags: [UserAuth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - aadhaarNumber
 *             properties:
 *               aadhaarNumber:
 *                 type: string
 *                 example: 123456789012
 *     responses:
 *       200:
 *         description: OTP sent successfully
 *       400:
 *         description: Aadhaar missing
 *       404:
 *         description: Aadhaar not found
 */
router.post("/get-otp", entryLogger, getOtpForLogin, exitLogger);

/**
 * @swagger
 * /api/user/login:
 *   post:
 *     summary: Login user with Aadhaar & OTP
 *     tags: [UserAuth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - aadhaarNumber
 *               - otp
 *             properties:
 *               aadhaarNumber:
 *                 type: string
 *                 example: 123456789012
 *               otp:
 *                 type: string
 *                 example: 123456
 *     responses:
 *       200:
 *         description: Successful login
 *       400:
 *         description: Invalid OTP or missing data
 *       404:
 *         description: User not found
 */
router.post("/login", entryLogger, userLoginWithOtp, exitLogger);

/**
 * @swagger
 * /api/user/logout:
 *   post:
 *     summary: User logout
 *     tags: [UserAuth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Successfully logged out
 *       401:
 *         description: Unauthorized
 */
router.post("/logout", entryLogger, authenticateUser, userLogout, exitLogger);


/**
 * @swagger
 * /api/user/refresh-token:
 *   post:
 *     summary: Refresh access token
 *     tags: [UserAuth]
 *     description: Issues a new access token using the refresh token stored in cookies.
 *     responses:
 *       200:
 *         description: New access token issued
 *       401:
 *         description: Invalid or expired refresh token
 */
router.post("/refresh-token",entryLogger,authenticateUser, refreshUserToken,exitLogger);

export default router;
