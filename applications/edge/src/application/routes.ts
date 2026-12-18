import { Hono } from "hono";
import { cors } from "hono/cors";

import { readEdgeEnvironment } from "@/environment/read";
import { buildHealthReport } from "@/health/report";

type EdgeBindings = {
  Bindings: Record<string, string>;
};

export const edgeApplication = new Hono<EdgeBindings>();

edgeApplication.use(
  cors({
    origin: (_requestOrigin, context) => readEdgeEnvironment(context.env).ALLOWED_ORIGIN,
    allowMethods: ["GET", "POST"],
  }),
);

edgeApplication.get("/health", (context) => context.json(buildHealthReport()));
