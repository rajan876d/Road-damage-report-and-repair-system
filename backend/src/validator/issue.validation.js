import { z } from "zod";

const createIssueSchema = z.object({
  locationName: z.string().trim().min(1),
  roadType: z.enum(["Main", "Local", "Highway"]).default("Local"),
  nearBusRoute: z.boolean().default(false),
  nearSchoolOrHospital: z.boolean().default(false),
  damageType: z.enum([
    "pothole",
    "crack",
    "broken_edge",
    "waterlogging",
    "zebra_crossing",
    "traffic_sign",
    "footpath",
    "divider",
    "other",
  ]),
  damageSeverity: z.enum(["small", "medium", "large"]).default("medium"),
  otherType: z.enum(["zebra_crossing", "traffic_sign", "footpath", "divider"]).optional(),
  description: z.string().optional(),
  photo: z.string().url().optional(),
  location: z.object({
    lat: z.number().min(27.64).max(27.78),
    lng: z.number().min(85.25).max(85.42),
  }),
});

export default createIssueSchema ;