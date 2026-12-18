import { Hono } from "hono";

import { buildHealthReport } from "@/health/report";

export const edgeApplication = new Hono();

edgeApplication.get("/api/health", (context) => context.json(buildHealthReport()));
