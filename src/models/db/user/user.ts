import mongoose, { Document, Schema } from "mongoose";

export interface UserDocument extends Document {
  aadhaarNumber: string;
  name: string;
  mobile: string;
  email: string;
  panchayatId: mongoose.Types.ObjectId;

  dateOfBirth?: Date;
  gender?: "male" | "female" | "other";
  address?: string;
}

const userSchema = new Schema<UserDocument>(
  {
    aadhaarNumber: {
      type: String,
      required: true,
      unique: true,
      match: [/^\d{12}$/, "Aadhaar must be a 12-digit number"],
    },
    name: {
      type: String,
      required: true,
    },
    mobile: {
      type: String,
      required: true,
      match: [/^[6-9]\d{9}$/, "Invalid Indian mobile number"],
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email format"],
    },
    panchayatId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Panchayat",
      required: true,
    },
    dateOfBirth: { type: Date },
    gender: { type: String, enum: ["male", "female", "other"] },
    address: { type: String },
  },
  { timestamps: true }
);

const User = mongoose.model<UserDocument>("User", userSchema);

export default User;
