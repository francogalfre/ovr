import { describe, expect, test } from "bun:test";

type HeaderRule = {
  pattern: string;
  detached: string[];
  headers: Map<string, string>;
};

function readPublicFile(path: string): Promise<string> {
  return Bun.file(new URL(path, import.meta.url)).text();
}

function parseHeaderRules(source: string): HeaderRule[] {
  const rules: HeaderRule[] = [];
  let currentRule: HeaderRule | null = null;

  for (const line of source.split("\n")) {
    if (line.trim() === "" || line.trimStart().startsWith("#")) {
      continue;
    }

    if (!line.startsWith(" ")) {
      currentRule = { pattern: line.trim(), detached: [], headers: new Map() };
      rules.push(currentRule);
      continue;
    }

    if (currentRule === null) {
      continue;
    }

    const trimmedLine = line.trim();
    if (trimmedLine.startsWith("! ")) {
      currentRule.detached.push(trimmedLine.slice(2).trim().toLowerCase());
      continue;
    }

    const separatorIndex = trimmedLine.indexOf(":");
    const name = trimmedLine.slice(0, separatorIndex).trim().toLowerCase();
    const value = trimmedLine.slice(separatorIndex + 1).trim();
    currentRule.headers.set(name, value);
  }

  return rules;
}

function matchesPattern(pattern: string, path: string): boolean {
  if (pattern.endsWith("/*")) {
    return path.startsWith(pattern.slice(0, -1));
  }

  return pattern === path;
}

function selectHeaders(rules: readonly HeaderRule[], path: string): Record<string, string> {
  const selected = new Map<string, string>();
  const matchingRules = rules
    .filter((rule) => matchesPattern(rule.pattern, path))
    .toSorted((first, second) => first.pattern.localeCompare(second.pattern, "en"));

  for (const rule of matchingRules) {
    for (const name of rule.detached) {
      selected.delete(name);
    }

    for (const [name, value] of rule.headers) {
      const previousValue = selected.get(name);
      selected.set(name, previousValue === undefined ? value : `${previousValue}, ${value}`);
    }
  }

  return Object.fromEntries(selected);
}

function readPolicyDirectives(policy: string): Map<string, string> {
  const directives = new Map<string, string>();

  for (const part of policy.split(";")) {
    const trimmedPart = part.trim();
    if (trimmedPart === "") {
      continue;
    }

    const separatorIndex = trimmedPart.indexOf(" ");
    const name = separatorIndex === -1 ? trimmedPart : trimmedPart.slice(0, separatorIndex);
    const value = separatorIndex === -1 ? "" : trimmedPart.slice(separatorIndex + 1).trim();
    directives.set(name, value);
  }

  return directives;
}

function readPermissions(policy: string): Map<string, string> {
  const permissions = new Map<string, string>();

  for (const part of policy.split(",")) {
    const trimmedPart = part.trim();
    const separatorIndex = trimmedPart.indexOf("=");
    permissions.set(
      trimmedPart.slice(0, separatorIndex).trim(),
      trimmedPart.slice(separatorIndex + 1).trim(),
    );
  }

  return permissions;
}

const headerSource = await readPublicFile("../../public/_headers");
const rules = parseHeaderRules(headerSource);

describe("static asset headers", () => {
  test("sends transport, sniffing, referrer, clickjacking and isolation headers on every path", () => {
    const headers = selectHeaders(rules, "/");

    expect(headers["strict-transport-security"]).toBe("max-age=31536000; includeSubDomains");
    expect(headers["strict-transport-security"]).not.toContain("preload");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("no-referrer");
    expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
    expect(headers["cross-origin-resource-policy"]).toBe("same-origin");
    expect(headers["x-frame-options"]).toBe("DENY");
  });

  test("keeps the content security policy strict", () => {
    const headers = selectHeaders(rules, "/");
    const directives = readPolicyDirectives(headers["content-security-policy"] ?? "");

    expect(directives.get("default-src")).toBe("'self'");
    expect(directives.get("script-src")).toBe("'self' 'wasm-unsafe-eval'");
    expect(directives.get("style-src")).toBe("'self'");
    expect(directives.get("object-src")).toBe("'none'");
    expect(directives.get("frame-ancestors")).toBe("'none'");
    expect(directives.get("base-uri")).toBe("'self'");
    expect(directives.get("connect-src")).toContain("https://api.openai.com");
    expect(directives.get("connect-src")).toContain("https://generativelanguage.googleapis.com");
    expect(headers["content-security-policy"]).not.toContain("'unsafe-inline'");
    expect(headers["content-security-policy"]).not.toContain("'unsafe-eval'");
    expect(directives.has("upgrade-insecure-requests")).toBe(true);
  });

  test("allows only the features the app uses and denies the rest", () => {
    const headers = selectHeaders(rules, "/");
    const permissions = readPermissions(headers["permissions-policy"] ?? "");

    expect(permissions.get("camera")).toBe("(self)");
    expect(permissions.get("microphone")).toBe("(self)");
    expect(permissions.get("screen-wake-lock")).toBe("(self)");
    expect(permissions.get("accelerometer")).toBe("(self)");
    expect(permissions.get("gyroscope")).toBe("(self)");
    expect(permissions.get("autoplay")).toBe("(self)");
    expect(permissions.get("fullscreen")).toBe("(self)");
    expect(permissions.get("geolocation")).toBe("()");
    expect(permissions.get("payment")).toBe("()");
    expect(permissions.get("usb")).toBe("()");
  });

  test("lets link previews fetch the social card without weakening other assets", () => {
    const cardHeaders = selectHeaders(rules, "/card.jpg");
    const assetHeaders = selectHeaders(rules, "/assets/main-abc.js");

    expect(cardHeaders["cross-origin-resource-policy"]).toBe("cross-origin");
    expect(assetHeaders["cross-origin-resource-policy"]).toBe("same-origin");
    expect(cardHeaders["x-frame-options"]).toBe("DENY");
  });
});
