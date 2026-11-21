import { z } from "zod";

export const createRequestSchema = z.object({
  requestType: z.enum(["zebra_crossing", "traffic_light", "divider"]),
  description: z.string().trim().max(1000).optional(),
  locationName: z.string().trim().min(1).max(160),
  location: z.object({
    lat: z.number().min(27.64).max(27.78),
    lng: z.number().min(85.25).max(85.42),
  }),
});

export const reviewRequestSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  adminNote: z.string().trim().max(1000).optional(),
});

export const updateStatusSchema = z.object({
  status: z.enum(["in_progress", "completed"]),
  completionNote: z.string().trim().max(1000).optional(),
});
