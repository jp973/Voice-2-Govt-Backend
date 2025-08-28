import bcrypt from "bcryptjs";
import Admin from "../models/db/admin/admin";
import { config } from "../config/config";

export async function seedAdminUser() {
  const { email, username, password } = config.seed;

  const exists = await Admin.findOne({ email });
  if (exists) {
    console.log("ℹ️ Admin already exists:", email);
    return;
  }

  const hash = await bcrypt.hash(password, 10);
  await Admin.create({ email, username, password: hash });
  console.log("🌱 Seeded admin:", email);
}
