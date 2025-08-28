import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { connectDB } from "./src/models/connection";
import { seedAdminUser } from "./src/seed/seedAdmin";
import { config } from "./src/config/config";
import adminRoutes from "./src/routes/admin/adminRoutes";
import swaggerUi from "swagger-ui-express";
import swaggerJsdoc from "swagger-jsdoc";
import { swaggerOptions } from "./src/Swagger/swaggerOptions";
import { logger } from "./src/utils/logger";
import userRoutes from "./src/routes/user/userCRUDRoutes";
import userAuthRoutes from "./src/routes/user/userAuthRoute";
import userComplaintRoutes from "./src/routes/user/complaintRoute";


const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(cookieParser());
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));

app.use("/api/admin", adminRoutes);
app.use("/api/admin/users", userRoutes);
app.use("/api/user", userAuthRoutes);
app.use("/api/user", userComplaintRoutes);




const specs = swaggerJsdoc(swaggerOptions);
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(specs, {
    customCss: ".swagger-ui { background:#e3f2fd; color: #263238; }",
  })
);
// fallback
app.use((_req, res) => res.status(404).json({ success: false, message: "Not Found" }));

(async () => {
  await connectDB();
  await seedAdminUser(); // feed admin on server start
  app.listen(config.port, () => {
    logger.info(`🚀 Server running on http://localhost:${config.port}`);
    logger.info(`Swagger docs at http://localhost:${config.port}/api-docs`);
  });
})();
