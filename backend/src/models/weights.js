import mongoose from "mongoose";

const weightsSchema = new mongoose.Schema({
  severity: { type: Number, default: 0.3 },
  roadImportance: { type: Number, default: 0.2 },
  reportCount: { type: Number, default: 0.35 },
  age: { type: Number, default: 0.15 },
  reappearCount: { type: Number, default: 1 },
});

export default mongoose.model("Weights", weightsSchema);
