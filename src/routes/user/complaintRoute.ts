import { Router } from "express";
import upload from "../../middleware/upload";
import passport from "../../middleware/passport";
import { entryLogger } from "../../middleware/entrypoint";
import { exitLogger } from "../../middleware/exitpoint";
import { createComplaint, getUserComplaints } from "../../controllers/user/complaintController";

export const authenticateUser = passport.authenticate("user-bearer", { session: false });

const router = Router();

// Multer storage configuration
// const storage = multer.diskStorage({
//   destination: "uploads/",
//   filename: (_req, file, cb) => {
//     cb(null, Date.now() + "-" + file.originalname);
//   }
// });
// const upload = multer({ storage });

/**
 * @swagger
 * tags:
 *   name: Complaints
 *   description: Complaint reporting and tracking
 */

/**
 * @swagger
 * /api/user/complaints:
 *   post:
 *     summary: Register a new complaint
 *     tags: [Complaints]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - mobile
 *               - description
 *             properties:
 *               mobile:
 *                 type: string
 *                 example: "9876543210"
 *               description:
 *                 type: string
 *                 example: "Streetlight not working near my house."
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Complaint registered successfully
 *       401:
 *         description: Unauthorized
 */
router.post("/complaints",entryLogger,authenticateUser,upload.single("image"),createComplaint,exitLogger);

/**
 * @swagger
 * /api/user/complaints:
 *   get:
 *     summary: Get all complaints for logged-in user
 *     tags: [Complaints]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of user complaints with status
 *       401:
 *         description: Unauthorized
 */
router.get("/complaints",entryLogger,authenticateUser,getUserComplaints,exitLogger);

export default router;
