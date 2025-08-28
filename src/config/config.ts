//src\config\config.ts
import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/spgcp",
  JWT_SECRET:process.env.JWT_SECRET ||"328b443ttd34832gyu6t4r64yt4t575y4y54y", 
  JWT_REFRESH_SECRET:process.env.JWT_REFRESH_SECRET ||"4y754t37f4fyfgyugygfdfddfjdhsfhdhfruiy8",
  nodeEnv: process.env.NODE_ENV || "development",
  EMAIL_USER: process.env.EMAIL_USER,
  EMAIL_PASS: process.env.EMAIL_PASS,
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:5000",
  
  jwt: {
    accessSecret: process.env.JWT_SECRET || "dev_access",
    refreshSecret: process.env.JWT_REFRESH_SECRET || "dev_refresh",
    accessTtl: process.env.JWT_ACCESS_TTL || "1d",
    refreshTtl: process.env.JWT_REFRESH_TTL || "30d"   
  },
  seed: {
    email: process.env.SEED_ADMIN_EMAIL || "super@gmail.com",
    username: process.env.SEED_ADMIN_USERNAME || "superadmin",
    password: process.env.SEED_ADMIN_PASSWORD || "super@123"
  }
};
