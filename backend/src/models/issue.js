import mongoose from "mongoose";

const issueSchema = new mongoose.Schema(
  {
    locationName: { type: String, required: true, trim: true },
    roadType: { type: String, enum: ["Main", "Local"], default: "Local" },
    nearBusRoute: { type: Boolean, default: false },
    nearSchoolOrHospital: { type: Boolean, default: false },
    damageType: {
      type: String,
      enum: [
        "pothole",
        "crack",
        "waterlogging",
        "zebra_crossing",
        "traffic_sign",
        "footpath",
        "divider",
        "other",
      ],
      required: true,
    },
    otherType: {
      type: String,
      enum: ["zebra_crossing", "traffic_sign", "footpath", "divider"],
    },
    description: { type: String, default: "" },
    photo: { type: String, default: "" },
    completionPhoto: { type: String, default: "" },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    reporters: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    reportCount: { type: Number, default: 1 },
    status: {
      type: String,
      enum: ["Pending", "In progress", "Fixed", "Invalid"],
      default: "Pending",
    },
    rejectionReason: { type: String, default: "", trim: true, maxlength: 500 },
    reappeared: { type: Boolean, default: false },
    previousIssue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Issue",
      default: null,
    },
    reappearCount: { type: Number, default: 0 },
    score: { type: Number, default: 0 },
    priorityScore: { type: Number, default: 0 },
    fixedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export default mongoose.model("Issue", issueSchema);
