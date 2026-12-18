import type { HealthReport } from "@/health/schema";

const SERVICE_NAME = "ovr-edge";

export function buildHealthReport(): HealthReport {
  return { status: "ok", service: SERVICE_NAME };
}
