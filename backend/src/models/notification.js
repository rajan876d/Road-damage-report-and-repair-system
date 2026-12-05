import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    issue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Issue",
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["status", "rejected", "fixed", "feedback", "info"],
      default: "info",
    },
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

export default mongoose.model("Notification", notificationSchema);
