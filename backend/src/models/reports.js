import mongoose from "mongoose";
const reportSchema = new mongoose.Schema(
  {
    issue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Issue",
      required: true,
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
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
    otherType: {
      type: String,
      enum: ["zebra_crossing", "traffic_sign", "footpath", "divider"],
    },
    photo: String,
    note: String,
  },
  { timestamps: true },
);
export default mongoose.model("Report", reportSchema);
