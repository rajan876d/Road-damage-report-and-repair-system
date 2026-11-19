import mongoose from "mongoose";

const requestSchema = new mongoose.Schema(
  {
    requestType: {
      type: String,
      enum: ["zebra_crossing", "traffic_light", "divider"],
      required: true,
    },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    locationName: { type: String, required: true, trim: true, maxlength: 160 },
    location: {
      lat: { type: Number, required: true, min: 27.64, max: 27.78 },
      lng: { type: Number, required: true, min: 85.25, max: 85.42 },
    },
    nearSchoolOrHospital: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    adminNote: { type: String, trim: true, maxlength: 1000, default: "" },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

export default mongoose.model("Request", requestSchema);
