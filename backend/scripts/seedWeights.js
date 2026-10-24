import mongoose from "mongoose";
import config from "../src/config/config.js";
import Weights from "../src/models/weights.js";
import { buildMatrix, calculateAHP } from "../algorithms/aph.js";

const comparisons = {
  severityVsRoad: 2,
  severityVsReports: 3,
  severityVsAge: 4,
  roadVsReports: 2,
  roadVsAge: 3,
  reportsVsAge: 2,
};

const result = calculateAHP(buildMatrix(comparisons));
console.log("CR:", result.CR);

if (!result.isConsistent) {
  process.exitCode = 1;
} else {
  try {
    await mongoose.connect(config.mongodbUrl);
    const weights = await Weights.findOneAndUpdate(
      {},
      { $set: result.weights },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    console.log("Weights saved:", weights);
  } catch (error) {
    console.error("Failed to save weights:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
