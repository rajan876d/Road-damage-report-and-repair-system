import Request from "../models/Request.js";
import {
  clusterRequests,
  supportScore,
} from "../../algorithms/requestCluster.js";

const createRequest = async (userId, data) => {
  const request = await Request.create({
    ...data,
    reportedBy: userId,
  });
  return request;
};

const getMyRequests = async (userId) =>
  Request.find({ reportedBy: userId })
    .sort({ createdAt: -1 })
    .lean();

const getClusteredPendingRequests = async () => {
  const requests = await Request.find({ status: "pending" })
    .populate({ path: "reportedBy", select: "name email" })
    .lean();

  return clusterRequests(requests)
    .map((group) => ({
      ...group,
      score: supportScore(group),
    }))
    .sort((a, b) => b.score - a.score);
};

const reviewRequest = async (requestId, status, adminNote = "") => {
  const request = await Request.findById(requestId);
  if (!request) throw new Error("Request not found");
  if (request.status !== "pending") throw new Error("Request has already been reviewed");

  const pendingRequests = await Request.find({ status: "pending" }).lean();
  const cluster = clusterRequests(pendingRequests).find((group) =>
    group.items.some((item) => String(item._id) === String(requestId)),
  );
  if (!cluster) throw new Error("Request cluster not found");

  const requestIds = cluster.items.map((item) => item._id);
  await Request.updateMany(
    { _id: { $in: requestIds }, status: "pending" },
    { $set: { status, adminNote: adminNote.trim() } },
  );

  return Request.find({ _id: { $in: requestIds } })
    .sort({ createdAt: -1 })
    .lean();
};

export default {
  createRequest,
  getMyRequests,
  getClusteredPendingRequests,
  reviewRequest,
};
