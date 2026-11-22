import express from "express";
import auth from "../middleware/auth.js";
import adminOnly from "../middleware/adminOnly.js";
import validate from "../middleware/validate.js";
import uploadPhoto from "../middleware/uploadPhoto.js";
import createIssueSchema from "../validator/issue.validation.js";
import issuecontroller from "../controllers/issue.controller.js";


const router = express.Router();

router.post("/photo", auth, uploadPhoto, issuecontroller.uploadPhoto);
router.post("/", auth, validate(createIssueSchema), issuecontroller.createIssue);
router.get("/mine", auth, issuecontroller.getMyReports);
router.get("/locations", auth, issuecontroller.getReportedLocations);
router.get("/priority", auth, adminOnly, issuecontroller.getPriorityList);
router.get("/completed", auth, adminOnly, issuecontroller.getCompletedIssues);
router.delete("/:id", auth, issuecontroller.deleteMyReport);
router.patch("/:id/status", auth, adminOnly, issuecontroller.updateIssueStatus);
router.patch("/:id/feedback", auth, issuecontroller.submitIssueFeedback);
export default router;