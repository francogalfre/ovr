import { describe, expect, test } from "bun:test";
import { z } from "zod";

import type { JsonObject, JsonValue } from "@ovr/contracts/live/contract";
import { buildFunctionTool } from "@ovr/openai/tools/definitions";
import { OVR_TOOL_DEFINITIONS } from "@ovr/shared/tools/catalog";

import { CHECK_RESPONSE_SCHEMA } from "@ovr/live/check/format";
import { SCENE_RESPONSE_SCHEMA } from "@ovr/live/object/format";
import { PHOTO_RESPONSE_SCHEMA } from "@ovr/live/photo/format";
import { POINT_RESPONSE_SCHEMA } from "@ovr/live/point/format";
import { SKETCH_RESPONSE_SCHEMA } from "@ovr/live/sketch/format";

const SUPPORTED_KEYWORDS = new Set([
  "type",
  "properties",
  "required",
  "additionalProperties",
  "items",
  "enum",
  "anyOf",
  "description",
  "minLength",
  "maxLength",
  "pattern",
  "format",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "multipleOf",
  "minItems",
  "maxItems",
]);

const MAXIMUM_NESTING_LEVELS = 10;

const MAXIMUM_PROPERTY_COUNT = 5_000;

const MAXIMUM_ENUM_VALUE_COUNT = 1_000;

const MAXIMUM_NAME_CODE_POINTS = 120_000;

const FUNCTION_NAME_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;

const SchemaNodeSchema = z.looseObject({
  type: z.string().optional(),
  properties: z.record(z.string(), z.json()).optional(),
  required: z.array(z.string()).optional(),
  additionalProperties: z.boolean().optional(),
  items: z.json().optional(),
  anyOf: z.array(z.json()).optional(),
  enum: z.array(z.json()).optional(),
});

type SchemaNode = z.infer<typeof SchemaNodeSchema>;

const RESPONSE_SCHEMAS: ReadonlyArray<readonly [string, JsonObject]> = [
  ["point", POINT_RESPONSE_SCHEMA],
  ["check", CHECK_RESPONSE_SCHEMA],
  ["sketch", SKETCH_RESPONSE_SCHEMA],
  ["scene", SCENE_RESPONSE_SCHEMA],
  ["photo", PHOTO_RESPONSE_SCHEMA],
];

function listNodes(schema: JsonValue, level: number): { node: SchemaNode; level: number }[] {
  const node = SchemaNodeSchema.parse(schema);
  const children = [
    ...Object.values(node.properties ?? {}),
    ...(node.items === undefined ? [] : [node.items]),
    ...(node.anyOf ?? []),
  ];
  const nextLevel = node.type === "object" ? level + 1 : level;

  return [{ node, level }, ...children.flatMap((child) => listNodes(child, nextLevel))];
}

describe("OpenAI strict response schemas", () => {
  for (const [name, schema] of RESPONSE_SCHEMAS) {
    const nodes = listNodes(schema, 1);
    const objects = nodes.filter(({ node }) => node.type === "object");

    test(`${name}: the root is an object and not anyOf`, () => {
      expect(schema["type"]).toBe("object");
      expect(schema["anyOf"]).toBeUndefined();
    });

    test(`${name}: only the supported keywords, no oneOf, allOf or not`, () => {
      const keywords = nodes.flatMap(({ node }) => Object.keys(node));

      expect(keywords.filter((keyword) => !SUPPORTED_KEYWORDS.has(keyword))).toEqual([]);
    });

    test(`${name}: every object sets additionalProperties to false`, () => {
      expect(objects.every(({ node }) => node.additionalProperties === false)).toBe(true);
    });

    test(`${name}: every object lists all its properties as required`, () => {
      for (const { node } of objects) {
        expect([...(node.required ?? [])].toSorted()).toEqual(
          Object.keys(node.properties ?? {}).toSorted(),
        );
      }
    });

    test(`${name}: within the nesting, property, enum and string size limits`, () => {
      const propertyNames = nodes.flatMap(({ node }) => Object.keys(node.properties ?? {}));
      const enumValues = nodes.flatMap(({ node }) => node.enum ?? []);
      const size = [...propertyNames, ...enumValues].join("").length;

      expect(Math.max(...objects.map(({ level }) => level))).toBeLessThanOrEqual(
        MAXIMUM_NESTING_LEVELS,
      );
      expect(propertyNames.length).toBeLessThanOrEqual(MAXIMUM_PROPERTY_COUNT);
      expect(enumValues.length).toBeLessThanOrEqual(MAXIMUM_ENUM_VALUE_COUNT);
      expect(size).toBeLessThanOrEqual(MAXIMUM_NAME_CODE_POINTS);
    });
  }
});

describe("OpenAI function tools", () => {
  for (const definition of OVR_TOOL_DEFINITIONS) {
    test(`${definition.name}: opts out of strict mode explicitly, since optional fields need it`, () => {
      expect(buildFunctionTool(definition)["strict"]).toBe(false);
    });

    test(`${definition.name}: has a valid function name and an object schema`, () => {
      expect(definition.name).toMatch(FUNCTION_NAME_PATTERN);
      expect(definition.parameters["type"]).toBe("object");
      expect(() => listNodes(definition.parameters, 1)).not.toThrow();
    });
  }
});
