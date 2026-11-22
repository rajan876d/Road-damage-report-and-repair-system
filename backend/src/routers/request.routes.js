import express from "express";
import auth from "../middleware/auth.js";
import adminOnly from "../middleware/adminOnly.js";
import uploadPhoto from "../middleware/uploadPhoto.js";
import validate from "../middleware/validate.js";
import {
  createRequestSchema,
  reviewRequestSchema,
  updateStatusSchema,
} from "../validator/request.validation.js";
import requestController from "../controllers/request.controller.js";

const router = express.Router();

router.post("/", auth, validate(createRequestSchema), requestController.createRequest);
router.get("/completed", requestController.getCompletedRequests);
router.get("/my", auth, requestController.getMyRequests);
router.get("/hotspots", auth, adminOnly, requestController.getHotspots);
router.get("/pending", auth, adminOnly, requestController.getClusteredPendingRequests);
router.get("/active", auth, adminOnly, requestController.getClusteredActiveRequests);
router.delete("/:id", auth, requestController.deleteMyRequest);
router.patch(
  "/:id/status",
  auth,
  adminOnly,
  uploadPhoto,
  validate(updateStatusSchema),
  requestController.updateRequestStatus,
);
router.patch(
  "/:id/review",
  auth,
  adminOnly,
  validate(reviewRequestSchema),
  requestController.reviewRequest,
);

export default router;
