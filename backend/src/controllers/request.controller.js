import requestService from "../services/request.service.js";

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

const getClusteredPendingRequests = async (_req, res) => {
  try {
    const groups = await requestService.getClusteredPendingRequests();
    res.status(200).json(groups);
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

export default {
  createRequest,
  getMyRequests,
  getClusteredPendingRequests,
  reviewRequest,
};
