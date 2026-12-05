import Request from "../models/Request.js";
import { clusterRequests } from "../../algorithms/requestCluster.js";
import { detectHotspots } from "../../algorithms/hotspot.js";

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

const deleteMyRequest = async (requestId, userId) => {
  const deletedRequest = await Request.findOneAndDelete({
    _id: requestId,
    status: "pending",
    reportedBy: userId,
  });
  if (deletedRequest) return;

  const request = await Request.findById(requestId)
    .select("status reportedBy")
    .lean();
  if (!request) throw new Error("Request not found");
  if (String(request.reportedBy) !== String(userId)) {
    throw new Error("You can only delete requests you submitted");
  }
  if (request.status !== "pending") {
    throw new Error("Only pending requests can be deleted");
  }

  throw new Error("Unable to delete the request. Please try again.");
};

const getClusteredPendingRequests = async () => {
  const requests = await Request.find({ status: "pending" })
    .populate({ path: "reportedBy", select: "name email" })
    .lean();

  return clusterRequests(requests).sort((a, b) => {
    if (a.count !== b.count) return b.count - a.count;
    const oldestA = Math.min(...a.items.map((item) => new Date(item.createdAt).getTime()));
    const oldestB = Math.min(...b.items.map((item) => new Date(item.createdAt).getTime()));
    return oldestA - oldestB;
  });
};

const getClusteredActiveRequests = async () => {
  const requests = await Request.find({
    status: { $in: ["approved", "in_progress"] },
  })
    .populate({ path: "reportedBy", select: "name email" })
    .lean();

  return clusterRequests(requests).sort((a, b) => {
    if (a.count !== b.count) return b.count - a.count;
    const oldestA = Math.min(...a.items.map((item) => new Date(item.createdAt).getTime()));
    const oldestB = Math.min(...b.items.map((item) => new Date(item.createdAt).getTime()));
    return oldestA - oldestB;
  });
};

const getCompletedRequests = async () =>
  Request.find({ status: "completed" })
    .sort({ completedAt: -1 })
    .populate({ path: "reportedBy", select: "name email" })
    .lean();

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
  const reviewedStatus = status === "approved" ? "in_progress" : status;
  await Request.updateMany(
    { _id: { $in: requestIds }, status: "pending" },
    { $set: { status: reviewedStatus, adminNote: adminNote.trim() } },
  );

  return Request.find({ _id: { $in: requestIds } })
    .sort({ createdAt: -1 })
    .lean();
};

const updateRequestStatus = async (
  requestId,
  status,
  completionNote = "",
  imagePath = "",
) => {
  const request = await Request.findById(requestId).lean();
  if (!request) throw new Error("Request not found");

  const allowedTransitions = {
    approved: ["in_progress", "completed"],
    in_progress: ["completed"],
  };
  if (!allowedTransitions[request.status]?.includes(status)) {
    throw new Error(`Cannot change request status from ${request.status} to ${status}`);
  }

  const activeRequests = await Request.find({
    status: { $in: ["approved", "in_progress"] },
  }).lean();
  const cluster = clusterRequests(activeRequests).find((group) =>
    group.items.some((item) => String(item._id) === String(requestId)),
  );
  if (!cluster) throw new Error("Request cluster not found");

  const eligibleStatuses = status === "in_progress" ? ["approved"] : ["approved", "in_progress"];
  const requestIds = cluster.items
    .filter((item) => eligibleStatuses.includes(item.status))
    .map((item) => item._id);
  const update = { status };
  if (status === "completed") {
    update.completionNote = completionNote.trim();
    update.completionImage = imagePath;
    update.completedAt = new Date();
  }

  await Request.updateMany(
    { _id: { $in: requestIds }, status: { $in: eligibleStatuses } },
    { $set: update },
  );

  return Request.find({ _id: { $in: requestIds } })
    .sort({ createdAt: -1 })
    .lean();
};

const getHotspots = async () => {
  const requests = await Request.find({ status: "pending" }).lean();
  return detectHotspots(requests);
};

export default {
  createRequest,
  deleteMyRequest,
  getMyRequests,
  getClusteredPendingRequests,
  getClusteredActiveRequests,
  getCompletedRequests,
  getHotspots,
  reviewRequest,
  updateRequestStatus,
};
