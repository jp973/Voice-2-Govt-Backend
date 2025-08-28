// src/controllers/user/complaintController.ts
import { Request, Response } from "express";
import Complaint from "../../models/db/user/complaint";
import { uploadBufferToAzure, generateSasUrl } from "../../utils/azureBlob";


interface MulterRequest extends Request {
  file?: Express.Multer.File; // multer memoryStorage sets .buffer
}


export const createComplaint = async (req: MulterRequest, res: Response) => {
  try {
    const user = req.user as any;
    const { mobile, description } = req.body;

    let blobName: string | undefined;
    let signedUrl: string | undefined;

    if (req.file && req.file.buffer) {
      const safeName = `${Date.now()}-${(req.file.originalname || "upload").replace(/\s+/g, "-")}`;
      blobName = await uploadBufferToAzure(req.file.buffer, safeName, req.file.mimetype || "application/octet-stream");
      signedUrl = generateSasUrl(blobName, 60); // signed URL valid 1h
    }

    const complaint = await Complaint.create({
      userId: user._id,
      name: user.name,
      mobile,
      description,
      imageUrl: blobName, // store only blobName
      status: "pending"
    });

    return res.status(201).json({
      success: true,
      message: "Your complaint has been registered. It will be resolved within 24 hours.",
      complaintId: complaint._id,
      imageUrl: signedUrl, // return working signed URL to client
    });
  } catch (err) {
    console.error("createComplaint error:", err);
    return res.status(500).json({ success: false, message: "Failed to register complaint", error: String(err) });
  }
};



export const getUserComplaints = async (req: Request, res: Response) => {
  try {
    const user = req.user as any;
    const complaints = await Complaint.find({ userId: user._id }).sort({ createdAt: -1 });

    const complaintsWithUrls = complaints.map((c) => {
      const obj = c.toObject();
      if (obj.imageUrl) {
        obj.imageUrl = generateSasUrl(obj.imageUrl, 60); // valid for 1h
      }
      return obj;
    });

    return res.status(200).json({ success: true, complaints: complaintsWithUrls });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to fetch complaints", error: err });
  }
};
