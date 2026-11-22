import requestService from "../services/request.service.js";
import cloudinaryService from "../services/cloudinary.service.js";

const createRequest = async (req, res) => {
  try {
    const request = await requestService.createRequest(req.user.id, req.body);
    res.status(201).json({
      message: "Facility request submitted",
      request,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const getMyRequests = async (req, res) => {
  try {
    const requests = await requestService.getMyRequests(req.user.id);
    res.status(200).json(requests);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const deleteMyRequest = async (req, res) => {
  try {
    await requestService.deleteMyRequest(req.params.id, req.user.id);
    res.status(200).json({ message: "Request deleted." });
  } catch (err) {
    const status =
      err.message === "Request not found"
        ? 404
        : err.message === "You can only delete requests you submitted"
          ? 403
          : err.message === "Only pending requests can be deleted"
            ? 409
            : 400;
    res.status(status).json({ message: err.message });
  }
};

const getClusteredPendingRequests = async (_req, res) => {
  try {
    const groups = await requestService.getClusteredPendingRequests();
    res.status(200).json(groups);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const getClusteredActiveRequests = async (_req, res) => {
  try {
    const groups = await requestService.getClusteredActiveRequests();
    res.status(200).json(groups);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const getCompletedRequests = async (_req, res) => {
  try {
    const requests = await requestService.getCompletedRequests();
    res.status(200).json(requests);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const getHotspots = async (_req, res) => {
  try {
    const hotspots = await requestService.getHotspots();
    res.status(200).json(hotspots);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const reviewRequest = async (req, res) => {
  try {
    const requests = await requestService.reviewRequest(
      req.params.id,
      req.body.status,
      req.body.adminNote ?? "",
    );
    res.status(200).json({
      message: "Request group reviewed",
      requests,
    });
  } catch (err) {
    const status = err.message === "Request not found" ? 404 : 400;
    res.status(status).json({ message: err.message });
  }
};

const updateRequestStatus = async (req, res) => {
  try {
    const imagePath = req.file
      ? await cloudinaryService.uploadPhoto(req.file, "facility-request-completions")
      : "";
    const requests = await requestService.updateRequestStatus(
      req.params.id,
      req.body.status,
      req.body.completionNote ?? "",
      imagePath,
    );
    res.status(200).json({ message: "Request group status updated", requests });
  } catch (err) {
    if (err.code === "CLOUDINARY_NOT_CONFIGURED") {
      res.status(500).json({ message: err.message });
      return;
    }
    const providerStatus = Number(err.http_code);
    if (Number.isInteger(providerStatus)) {
      console.error("Cloudinary request completion upload failed:", {
        httpCode: providerStatus,
        message: err.message,
      });
      res.status(502).json({ message: "Cloudinary could not store the completion image." });
      return;
    }
    const status = err.message === "Request not found" ? 404 : 400;
    res.status(status).json({ message: err.message });
  }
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
