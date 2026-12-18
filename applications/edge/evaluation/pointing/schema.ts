import { z } from "zod";

const COORDINATE_MINIMUM = 0;
const COORDINATE_MAXIMUM = 1000;
const PHOTO_FILE_NAME_PATTERN = /^[a-z0-9]+\.jpg$/;
const RESULT_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const coordinateSchema = z.number().min(COORDINATE_MINIMUM).max(COORDINATE_MAXIMUM);

export const PointingPointSchema = z.tuple([coordinateSchema, coordinateSchema]);

const boxCoordinatesSchema = z.tuple([
  coordinateSchema,
  coordinateSchema,
  coordinateSchema,
  coordinateSchema,
]);

type PointingBoxCoordinates = z.infer<typeof boxCoordinatesSchema>;

export const PointingBoxSchema = boxCoordinatesSchema.refine(hasOrderedEdges, {
  message: "box minimum must be below maximum",
});

export type PointingPoint = z.infer<typeof PointingPointSchema>;
export type PointingBox = z.infer<typeof PointingBoxSchema>;

type PointingCaseFields = {
  point: PointingPoint;
  box: PointingBox;
};

export const PointingCaseSchema = z
  .object({
    photo: z.string().regex(PHOTO_FILE_NAME_PATTERN),
    label: z.string().trim().min(1),
    point: PointingPointSchema,
    radius: z.number().positive().max(COORDINATE_MAXIMUM),
    box: PointingBoxSchema,
  })
  .refine(isPointInsideBox, { message: "point must be inside its box" });

export type PointingCase = z.infer<typeof PointingCaseSchema>;

export const PointingCasesSchema = z.array(PointingCaseSchema);

export const EvaluationModelSchema = z.enum([
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-robotics-er-2-preview",
  "gpt-6-luna",
]);

export type EvaluationModelId = z.infer<typeof EvaluationModelSchema>;

export const PromptVariantSchema = z.enum(["direct", "detailed"]);

export type PromptVariantId = z.infer<typeof PromptVariantSchema>;

export type ModelPrice = {
  inputInDollars: number;
  outputInDollars: number;
};

const evaluationCoordinateSchema = z.number().finite();

export const EvaluationPointSchema = z.tuple([
  evaluationCoordinateSchema,
  evaluationCoordinateSchema,
]);

export const EvaluationBoxSchema = z.tuple([
  evaluationCoordinateSchema,
  evaluationCoordinateSchema,
  evaluationCoordinateSchema,
  evaluationCoordinateSchema,
]);

export type EvaluationPoint = z.infer<typeof EvaluationPointSchema>;
export type EvaluationBox = z.infer<typeof EvaluationBoxSchema>;

export const EvaluationAnswerItemSchema = z.object({
  label: z.string(),
  point: EvaluationPointSchema,
  box: EvaluationBoxSchema.optional(),
  confidence: z.number().finite().optional(),
});

export const EvaluationAnswerSchema = z.array(EvaluationAnswerItemSchema);

export type EvaluationAnswerItem = z.infer<typeof EvaluationAnswerItemSchema>;
export type EvaluationAnswer = z.infer<typeof EvaluationAnswerSchema>;

export type PreparedEvaluationCall = {
  call: EvaluationCall;
  answer: EvaluationAnswer | undefined;
};

export const EvaluationCallSchema = z.object({
  photo: z.string().regex(PHOTO_FILE_NAME_PATTERN),
  labels: z.array(z.string().trim().min(1)).min(1),
  rawText: z.string(),
  latencyInMilliseconds: z.number().nonnegative(),
  promptTokenCount: z.number().int().nonnegative(),
  candidatesTokenCount: z.number().int().nonnegative(),
});

export type EvaluationCall = z.infer<typeof EvaluationCallSchema>;

export const EvaluationPromptSchema = z.object({
  variant: PromptVariantSchema,
  calls: z.array(EvaluationCallSchema),
});

export type EvaluationPrompt = z.infer<typeof EvaluationPromptSchema>;

export const EvaluationResultSchema = z.object({
  model: EvaluationModelSchema,
  date: z.string().regex(RESULT_DATE_PATTERN),
  prompts: z.array(EvaluationPromptSchema),
});

export type EvaluationResult = z.infer<typeof EvaluationResultSchema>;

export type EvaluationRunOptions = {
  model: EvaluationModelId;
  promptVariants: PromptVariantId[];
};

export type PhotoLabels = {
  photo: string;
  labels: string[];
};

export type EvaluationFetcher = (url: string, options: RequestInit) => Promise<Response>;

export type GeminiEvaluationRequest = {
  fetch: EvaluationFetcher;
  apiKey: string;
  model: EvaluationModelId;
  image: string;
  prompt: string;
};

export type GeminiEvaluationAnswer = {
  rawText: string;
  promptTokenCount: number;
  candidatesTokenCount: number;
};

export type ScoreSummary = {
  caseCount: number;
  pointHits: number;
  pointAccuracy: number;
  boxHits: number;
  boxAccuracy: number;
  medianLatencyInMilliseconds: number;
  p95LatencyInMilliseconds: number;
  averageCostPerCallInDollars: number;
};

export type PromptScore = {
  variant: PromptVariantId;
  summary: ScoreSummary;
};

export type LatencyPercentiles = {
  medianLatencyInMilliseconds: number;
  p95LatencyInMilliseconds: number;
};

export type CaseScore = {
  isPointHit: boolean;
  isBoxHit: boolean;
};

const EvaluationUsageSchema = z.object({
  promptTokenCount: z.number().int().nonnegative().optional(),
  candidatesTokenCount: z.number().int().nonnegative().optional(),
});

const EvaluationPartSchema = z.object({
  text: z.string().optional(),
});

const EvaluationCandidateSchema = z.object({
  content: z
    .object({
      parts: z.array(EvaluationPartSchema),
    })
    .optional(),
});

export const EvaluationEnvelopeSchema = z.object({
  candidates: z.array(EvaluationCandidateSchema).min(1),
  usageMetadata: EvaluationUsageSchema.optional(),
});

export type EvaluationEnvelope = z.infer<typeof EvaluationEnvelopeSchema>;

function hasOrderedEdges(box: PointingBoxCoordinates): boolean {
  const [minimumY, minimumX, maximumY, maximumX] = box;

  return minimumY < maximumY && minimumX < maximumX;
}

function isPointInsideBox(pointingCase: PointingCaseFields): boolean {
  const [pointY, pointX] = pointingCase.point;
  const [minimumY, minimumX, maximumY, maximumX] = pointingCase.box;

  return pointY >= minimumY && pointY <= maximumY && pointX >= minimumX && pointX <= maximumX;
}
