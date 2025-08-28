import { Router } from "express";
import { createUser, getAllUsers, updateUser, deleteUser } from "../../controllers/user/userController";
import { entryLogger } from "../../middleware/entrypoint";
import { exitLogger } from "../../middleware/exitpoint";
import passport from "../../middleware/passport";

export const authenticateAdmin = passport.authenticate("admin", { session: false });

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User management (Admin only)
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       required:
 *         - aadhaarNumber
 *         - name
 *         - mobile
 *         - email
 *         - panchayatId
 *       properties:
 *         aadhaarNumber:
 *           type: string
 *           example: "123412341234"
 *         name:
 *           type: string
 *           example: "Ravi Kumar"
 *         mobile:
 *           type: string
 *           example: "9876543210"
 *         email:
 *           type: string
 *           example: "ravi.kumar@example.com"
 *         panchayatId:
 *           type: string
 *           description: Panchayat reference ID
 *           example: "64f1b2c3d4e5f67890123456"
 *         dateOfBirth:
 *           type: string
 *           format: date
 *           example: "1995-08-15"
 *         gender:
 *           type: string
 *           enum: [male, female, other]
 *           example: "male"
 *         address:
 *           type: string
 *           example: "123, MG Road, Bangalore"
 *       example:
 *         aadhaarNumber: "123412341234"
 *         name: "Ravi Kumar"
 *         mobile: "9876543210"
 *         email: "ravi.kumar@example.com"
 *         panchayatId: "64f1b2c3d4e5f67890123456"
 *         dateOfBirth: "1995-08-15"
 *         gender: "male"
 *         address: "123, MG Road, Bangalore"
 */

/**
 * @swagger
 * /api/admin/users:
 *   post:
 *     summary: Create a new user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/User'
 *     responses:
 *       201:
 *         description: User created successfully
 *       409:
 *         description: Aadhaar or Email already exists
 */
router.post("/", entryLogger, authenticateAdmin, createUser, exitLogger);

/**
 * @swagger
 * /api/admin/users:
 *   get:
 *     summary: Get all users (with filters, pagination, search)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           example: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           example: 10
 *         description: Number of users per page
 *       - in: query
 *         name: searchTerm
 *         schema:
 *           type: string
 *           example: John
 *         description: Text to search in given fields
 *       - in: query
 *         name: searchFields
 *         schema:
 *           type: string
 *           example: name,email,mobile
 *         description: Comma-separated list of fields to search in
 *     responses:
 *       200:
 *         description: List of users
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Users retrieved successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalCount:
 *                       type: integer
 *                       example: 50
 *                     users:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/User'
 */
router.get("/", entryLogger, authenticateAdmin, getAllUsers, exitLogger);

/**
 * @swagger
 * /api/admin/users/{id}:
 *   put:
 *     summary: Update a user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/User'
 *     responses:
 *       200:
 *         description: User updated successfully
 *       404:
 *         description: User not found
 */
router.put("/:id", entryLogger, authenticateAdmin, updateUser, exitLogger);

/**
 * @swagger
 * /api/admin/users/{id}:
 *   delete:
 *     summary: Delete a user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: User ID
 *     responses:
 *       200:
 *         description: User deleted successfully
 *       404:
 *         description: User not found
 */
router.delete("/:id", entryLogger, authenticateAdmin, deleteUser, exitLogger);

export default router;
