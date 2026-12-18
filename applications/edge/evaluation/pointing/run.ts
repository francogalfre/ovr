import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { z } from "zod";

import { DEFAULT_EVALUATION_MODEL_ID, GEMINI_MODEL_IDS } from "@evaluation/pointing/models";
import { buildEvaluationPrompt, PROMPT_VARIANTS } from "@evaluation/pointing/prompt";
import { requestEvaluationAnswer } from "@evaluation/pointing/request";
import {
  EvaluationModelSchema,
  PointingCasesSchema,
  PromptVariantSchema,
} from "@evaluation/pointing/schema";
import type {
  EvaluationCall,
  EvaluationModelId,
  EvaluationPrompt,
  EvaluationResult,
  EvaluationRunOptions,
  PhotoLabels,
  PointingCase,
  PromptVariantId,
} from "@evaluation/pointing/schema";

const ENVIRONMENT_SCHEMA = z.object({
  GEMINI_API_KEY: z.string().min(1),
});

const PHOTOS_DIRECTORY = join(import.meta.dir, "photos");

const CASES_FILE = join(import.meta.dir, "cases.json");

const RESULTS_DIRECTORY = join(import.meta.dir, "results");

export function parseEvaluationArguments(argumentsToParse: string[]): EvaluationRunOptions {
  const model = readModelArgument(argumentsToParse);
  const promptVariants = readPromptArguments(argumentsToParse);

  return { model, promptVariants };
}

export function buildResultFileName(model: EvaluationModelId, date: string): string {
  return `${model}-${date}.json`;
}

export function groupLabelsByPhoto(cases: PointingCase[]): PhotoLabels[] {
  const labelsByPhoto = new Map<string, Set<string>>();

  for (const pointingCase of cases) {
    const existingLabels = labelsByPhoto.get(pointingCase.photo) ?? new Set<string>();
    existingLabels.add(pointingCase.label);
    labelsByPhoto.set(pointingCase.photo, existingLabels);
  }

  return [...labelsByPhoto.entries()].map(([photo, labels]) => ({
    photo,
    labels: [...labels],
  }));
}

async function main(): Promise<void> {
  const apiKey = readGeminiApiKey();
  const options = parseEvaluationArguments(process.argv.slice(2));
  const cases = readCases();
  const photosWithLabels = groupLabelsByPhoto(cases);
  const prompts = await runPromptVariants(
    options.model,
    options.promptVariants,
    photosWithLabels,
    apiKey,
  );
  const result: EvaluationResult = {
    model: options.model,
    date: new Date().toISOString().slice(0, 10),
    prompts,
  };

  writeResult(result);
}

function readModelArgument(argumentsToParse: string[]): EvaluationModelId {
  const modelIndex = argumentsToParse.indexOf("--model");
  const modelValue =
    modelIndex === -1 ? DEFAULT_EVALUATION_MODEL_ID : argumentsToParse[modelIndex + 1];
  const parsedModel = EvaluationModelSchema.safeParse(modelValue);

  if (!parsedModel.success) {
    throw new Error("Provide a known model with --model");
  }

  if (!GEMINI_MODEL_IDS.includes(parsedModel.data)) {
    throw new Error("Only Gemini models run with GEMINI_API_KEY");
  }

  return parsedModel.data;
}

function readPromptArguments(argumentsToParse: string[]): PromptVariantId[] {
  const promptIndex = argumentsToParse.indexOf("--prompt");

  if (promptIndex === -1) {
    return [...PROMPT_VARIANTS];
  }

  const parsedPrompt = PromptVariantSchema.safeParse(argumentsToParse[promptIndex + 1]);

  if (!parsedPrompt.success) {
    throw new Error("Provide a known prompt with --prompt");
  }

  return [parsedPrompt.data];
}

function readGeminiApiKey(): string {
  const parsedEnvironment = ENVIRONMENT_SCHEMA.safeParse(process.env);

  if (!parsedEnvironment.success) {
    throw new Error("GEMINI_API_KEY is required");
  }

  return parsedEnvironment.data.GEMINI_API_KEY;
}

function readCases(): PointingCase[] {
  return PointingCasesSchema.parse(JSON.parse(readFileSync(CASES_FILE, "utf8")));
}

async function runPromptVariants(
  model: EvaluationModelId,
  promptVariants: PromptVariantId[],
  photosWithLabels: PhotoLabels[],
  apiKey: string,
): Promise<EvaluationPrompt[]> {
  const [firstVariant, ...remainingVariants] = promptVariants;

  if (firstVariant === undefined) {
    return [];
  }

  const calls = await runCalls(model, firstVariant, photosWithLabels, apiKey);
  reportEvent("prompt_finished", `${model} ${firstVariant} ${calls.length} calls`);

  const remainingPrompts = await runPromptVariants(
    model,
    remainingVariants,
    photosWithLabels,
    apiKey,
  );

  return [{ variant: firstVariant, calls }, ...remainingPrompts];
}

async function runCalls(
  model: EvaluationModelId,
  variant: PromptVariantId,
  photosWithLabels: PhotoLabels[],
  apiKey: string,
): Promise<EvaluationCall[]> {
  const [firstPhoto, ...remainingPhotos] = photosWithLabels;

  if (firstPhoto === undefined) {
    return [];
  }

  const call = await runCall(model, variant, firstPhoto, apiKey);
  reportEvent("call_finished", `${firstPhoto.photo} ${call.latencyInMilliseconds} ms`);

  const remainingCalls = await runCalls(model, variant, remainingPhotos, apiKey);

  return [call, ...remainingCalls];
}

async function runCall(
  model: EvaluationModelId,
  variant: PromptVariantId,
  photoLabels: PhotoLabels,
  apiKey: string,
): Promise<EvaluationCall> {
  const image = readPhotoBase64(photoLabels.photo);
  const prompt = buildEvaluationPrompt(variant, photoLabels.labels);
  const startedAt = performance.now();
  const answer = await requestEvaluationAnswer({
    fetch,
    apiKey,
    model,
    image,
    prompt,
  });
  const latencyInMilliseconds = performance.now() - startedAt;

  return {
    photo: photoLabels.photo,
    labels: photoLabels.labels,
    rawText: answer.rawText,
    latencyInMilliseconds,
    promptTokenCount: answer.promptTokenCount,
    candidatesTokenCount: answer.candidatesTokenCount,
  };
}

function readPhotoBase64(photo: string): string {
  return readFileSync(join(PHOTOS_DIRECTORY, photo)).toString("base64");
}

function writeResult(result: EvaluationResult): void {
  mkdirSync(RESULTS_DIRECTORY, { recursive: true });

  const resultFile = join(RESULTS_DIRECTORY, buildResultFileName(result.model, result.date));
  writeFileSync(resultFile, `${JSON.stringify(result, null, 2)}\n`);
  reportEvent("result_written", resultFile);
}

function reportEvent(event: string, detail: string): void {
  process.stdout.write(`${JSON.stringify({ event, detail })}\n`);
}

if (import.meta.main) {
  await main();
}
