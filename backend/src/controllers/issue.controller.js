import issueService from "../services/issue.service.js";
import cloudinaryService from "../services/cloudinary.service.js";

const createIssue = async (req, res) => {
  try {
    const { issue, merged } = await issueService.createIssue(req.user.id, req.body);
    res.status(merged ? 200 : 201).json({
      message: merged ? "Added to an existing report" : "Report created",
      issue,
      merged,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const uploadPhoto = async (req, res) => {
  if (!req.file) {
    res.status(400).json({ message: "Choose an image to upload." });
    return;
  }

  try {
    const photo = await cloudinaryService.uploadPhoto(req.file);
    res.status(201).json({ photo });
  } catch (err) {
    const providerStatus = Number(err.http_code);
    const providerMessage =
      err.code === "CLOUDINARY_NOT_CONFIGURED"
        ? err.message
        : providerStatus === 401 || providerStatus === 403
          ? "Cloudinary rejected the credentials. Verify the cloud name, API key, and API secret in backend/.env."
          : "Cloudinary could not store the image. Check the backend log for the provider error.";

    console.error("Cloudinary photo upload failed:", {
      code: err.code || "CLOUDINARY_UPLOAD_FAILED",
      httpCode: Number.isInteger(providerStatus) ? providerStatus : undefined,
      message: err.message,
    });
    res.status(err.code === "CLOUDINARY_NOT_CONFIGURED" ? 500 : 502).json({
      message: providerMessage,
    });
  }
};

const getPriorityList = async (req, res) => {
  try {
    const list = await issueService.getPriorityList();
    res.status(200).json(list);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const getReportedLocations = async (req, res) => {
  try {
    const locations = await issueService.getReportedLocations();
    res.status(200).json(locations);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const getCompletedIssues = async (req, res) => {
  try {
    const list = await issueService.getCompletedIssues();
    res.status(200).json(list);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const updateIssueStatus = async (req, res) => {
  try {
    const issue = await issueService.updateIssueStatus(
      req.params.id,
      req.body.status,
      req.body.rejectionReason ?? "",
      req.body.completionPhoto ?? "",
      req.body.repairNote ?? "",
    );
    res.status(200).json(issue);
  } catch (err) {
    const status = err.message === "Issue not found" ? 404 : 400;
    res.status(status).json({ message: err.message });
  }
};

const submitIssueFeedback = async (req, res) => {
  try {
    const feedback = await issueService.submitIssueFeedback(
      req.params.id,
      req.user.id,
      req.body.comment,
    );
    res.status(200).json({ feedback });
  } catch (err) {
    const status =
      err.message === "Issue not found"
        ? 404
        : err.message === "Only reporters can review a fixed issue"
          ? 403
          : 400;
    res.status(status).json({ message: err.message });
  }
};

const getMyReports = async (req, res) => {
  try {
    const reports = await issueService.getMyReports(req.user.id);
    res.status(200).json(reports);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteMyReport = async (req, res) => {
  try {
    const result = await issueService.deleteMyReport(req.params.id, req.user.id);
    res.status(200).json({
      message: result.issueDeleted
        ? "Report deleted."
        : "Your report was removed from the shared issue.",
    });
  } catch (err) {
    const status =
      err.message === "Issue not found"
        ? 404
        : err.message === "You can only delete reports you submitted"
          ? 403
          : err.message === "Only pending reports can be deleted"
            ? 409
            : 400;
    res.status(status).json({ message: err.message });
  }
};

export default {
  createIssue,
  deleteMyReport,
  getCompletedIssues,
  getMyReports,
  getPriorityList,
  getReportedLocations,
  submitIssueFeedback,
  updateIssueStatus,
  uploadPhoto,
};