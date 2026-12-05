import mongoose from "mongoose";

const issueFeedbackSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    comment: { type: String, trim: true, maxlength: 1000, required: true },
    submittedAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: null },
  },
  { _id: false },
);

const issueSchema = new mongoose.Schema(
  {
    locationName: { type: String, required: true, trim: true },
    roadType: { type: String, enum: ["Main", "Local", "Highway"], default: "Local" },
    nearBusRoute: { type: Boolean, default: false },
    nearSchoolOrHospital: { type: Boolean, default: false },
    damageType: {
      type: String,
      enum: [
        "pothole",
        "crack",
        "broken_edge",
        "waterlogging",
        "zebra_crossing",
        "traffic_sign",
        "footpath",
        "divider",
        "other",
      ],
      required: true,
    },
    damageSeverity: {
      type: String,
      enum: ["small", "medium", "large"],
      default: "medium",
    },
    otherType: {
      type: String,
      enum: ["zebra_crossing", "traffic_sign", "footpath", "divider"],
    },
    description: { type: String, default: "" },
    photo: { type: String, default: "" },
    completionPhoto: { type: String, default: "" },
    repairNote: { type: String, default: "", trim: true, maxlength: 1000 },
    feedbacks: { type: [issueFeedbackSchema], default: [] },
    weights: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Weights",
      required: true,
    },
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
    fixedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export default mongoose.model("Issue", issueSchema);
