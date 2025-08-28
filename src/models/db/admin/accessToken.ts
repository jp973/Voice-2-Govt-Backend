import mongoose, { Schema, Document } from "mongoose";

export interface IAccessToken extends Document {
  userId: mongoose.Types.ObjectId;
  userType: "admin" | "user";
  token: string;
  expiresAt: Date;
}

const accessTokenSchema = new Schema<IAccessToken>(
  {
    userId: { type: Schema.Types.ObjectId, required: true },
    userType: { type: String, enum: ["admin", "user"], required: true },
    token: { type: String, required: true },
    expiresAt: { type: Date, required: true }
  },
  { timestamps: true }
);

const AccessToken =
  mongoose.models.AccessToken || mongoose.model<IAccessToken>("AccessToken", accessTokenSchema);
export default AccessToken;
