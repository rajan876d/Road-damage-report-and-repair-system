import mongoose from "mongoose";
import config from "../src/config/config.js";
import Issue from "../src/models/issue.js";
import Weights from "../src/models/weights.js";

try {
  if (!config.mongodbUrl) {
    throw new Error("MONGODB_URL is not configured in backend/.env");
  }

  await mongoose.connect(config.mongodbUrl);
  const weights = await Weights.findOne().sort({ _id: 1 });
  if (!weights) {
    throw new Error("Weights are not set. Run npm run seed:weights first.");
  }

  const result = await Issue.updateMany(
    { $or: [{ weights: { $exists: false } }, { weights: null }] },
    { $set: { weights: weights._id } },
  );
  console.log(`Linked ${result.modifiedCount} issue(s) to weights ${weights._id}.`);
} catch (error) {
  console.error("Failed to link issues to weights:", error);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
