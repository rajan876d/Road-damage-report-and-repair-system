import mongoose from "mongoose";
import dotenv from "dotenv";
import Weights from "./models/weights.js"; // use your real file name

dotenv.config();

await mongoose.connect(process.env.MONGODB_URL); // use your real env name

await Weights.deleteMany();
await Weights.create({
  reportCount: 0.35,
  severity: 0.3,
  roadImportance: 0.2,
  age: 0.15,
});

console.log("Weights saved");
process.exit();