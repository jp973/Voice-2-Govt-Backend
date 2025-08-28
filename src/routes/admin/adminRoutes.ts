import { Router } from "express";
import { adminLogin, adminLogout } from "../../controllers/admin/adminAuth";
import { refreshAdminToken } from "../../controllers/admin/refreshAdminToken";
import { entryLogger } from "../../middleware/entrypoint";
import { exitLogger } from "../../middleware/exitpoint";
import passport from "../../middleware/passport";

export const authenticateAdmin = passport.authenticate("admin", { session: false });
export const authenticateUser = passport.authenticate("user-bearer", { session: false });

const router = Router();

/**
 * @swagger
 * tags:
 *   name: AdminAuth
 *   description: Admin authentication APIs
 */

/**
 * @swagger
 * /api/admin/login:
 *   post:
 *     summary: Admin login
 *     tags: [AdminAuth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 example: super@gmail.com
 *               password:
 *                 type: string
 *                 example: super@123
 *     responses:
 *       200:
 *         description: Successful login
 *       401:
 *         description: Invalid credentials
 */
router.post("/login", entryLogger,adminLogin,exitLogger);

/**
 * @swagger
 * /api/admin/logout:
 *   post:
 *     summary: Admin logout
 *     tags: [AdminAuth]
 *     security:
 *       - bearerAuth: []    # 🔐 requires token
 *     responses:
 *       200:
 *         description: Successfully logged out
 *       401:
 *         description: Unauthorized
 */
router.post("/logout",entryLogger,authenticateAdmin, adminLogout,exitLogger);


/**
 * @swagger
 * /api/admin/refresh-token:
 *   post:
 *     summary: Refresh access token
 *     tags: [AdminAuth]
 *     description: Issues a new access token using the refresh token stored in cookies.
 *     responses:
 *       200:
 *         description: New access token issued
 *       401:
 *         description: Invalid or expired refresh token
 */
router.post("/refresh-token",entryLogger,authenticateAdmin, refreshAdminToken,exitLogger);

export default router;
