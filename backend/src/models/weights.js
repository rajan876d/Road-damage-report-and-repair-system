import mongoose from "mongoose";

const weightsSchema = new mongoose.Schema({
  reportCount: { type: Number, default: 0.35 },
  severity: { type: Number, default: 0.3 },
  roadImportance: { type: Number, default: 0.2 },
  age: { type: Number, default: 0.15 },
});

export default mongoose.model("Weights", weightsSchema);
