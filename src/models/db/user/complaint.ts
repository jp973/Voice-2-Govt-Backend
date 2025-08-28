import mongoose, { Schema, Document } from "mongoose";

export interface IComplaint extends Document {
  userId: mongoose.Types.ObjectId;  // linked with logged in user (via Aadhaar login)
  name: string;
  mobile: string;
  description: string;
  imageUrl?: string;
  status: "pending" | "processing" | "resolved";
  createdAt: Date;
}

const complaintSchema = new Schema<IComplaint>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    mobile: { type: String, required: true },
    description: { type: String, required: true },
    imageUrl: { type: String },
    status: {
      type: String,
      enum: ["pending", "processing", "resolved"],
      default: "pending"
    }
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

export default mongoose.model<IComplaint>("Complaint", complaintSchema);
