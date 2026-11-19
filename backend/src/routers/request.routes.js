import express from "express";
import auth from "../middleware/auth.js";
import adminOnly from "../middleware/adminOnly.js";
import validate from "../middleware/validate.js";
import {
  createRequestSchema,
  reviewRequestSchema,
} from "../validator/request.validation.js";
import requestController from "../controllers/request.controller.js";

const router = express.Router();

router.post("/", auth, validate(createRequestSchema), requestController.createRequest);
router.get("/my", auth, requestController.getMyRequests);
router.get("/pending", auth, adminOnly, requestController.getClusteredPendingRequests);
router.patch(
  "/:id/review",
  auth,
  adminOnly,
  validate(reviewRequestSchema),
  requestController.reviewRequest,
);

export default router;
