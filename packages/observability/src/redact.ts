import type { LogFields, LogValue } from "@ovr/observability/schema";

const REDACTED = "[redacted]";
const REDACTED_SECRET = "[redacted secret]";
const REDACTED_MEDIA = "[redacted media]";
const REDACTED_BASE64 = "[redacted base64]";
const REDACTED_SDP = "[redacted sdp]";
const REDACTED_TRUNCATED = "[truncated]";
const REDACTED_QUERY_VALUE = "redacted";

export const REDACTED_VALUE = REDACTED;
export const REDACTED_SECRET_VALUE = REDACTED_SECRET;
export const REDACTED_MEDIA_VALUE = REDACTED_MEDIA;
export const REDACTED_BASE64_VALUE = REDACTED_BASE64;
export const REDACTED_SDP_VALUE = REDACTED_SDP;

const MAXIMUM_DEPTH = 8;
const MINIMUM_SECRET_LENGTH = 4;

const SECRET_KEYS = new Set([
  "apikey",
  "xgoogapikey",
  "xapikey",
  "authorization",
  "proxyauthorization",
  "cookie",
  "setcookie",
  "token",
  "accesstoken",
  "refreshtoken",
  "idtoken",
  "authtoken",
  "auth",
  "key",
  "bearertoken",
  "sessiontoken",
  "password",
  "passwd",
  "secret",
  "clientsecret",
  "apisecret",
  "credential",
  "credentials",
]);

const MEDIA_KEYS = new Set([
  "image",
  "images",
  "imagedata",
  "jpeg",
  "jpg",
  "png",
  "webp",
  "audio",
  "audiobase64",
  "imagebase64",
  "jpegbase64",
  "mediabase64",
  "base64",
  "inlinedata",
  "data",
  "dataurl",
  "sdp",
  "offersdp",
  "answersdp",
  "frame",
  "frames",
  "videoframe",
  "videoframes",
  "payload",
]);

const PRIVATE_KEYS = new Set(["fact", "facts"]);

const SENSITIVE_QUERY_KEYS = new Set([
  "key",
  "apikey",
  "xgoogapikey",
  "token",
  "accesstoken",
  "refreshtoken",
  "idtoken",
  "auth",
  "authorization",
  "secret",
  "password",
  "passwd",
  "signature",
  "sig",
  "code",
  "clientsecret",
]);

const SDP_PATTERN = /(?:^|[\r\n])v=0[\r\n]|a=(?:candidate|ice-ufrag|ice-pwd|fingerprint):/;
const DATA_URL_PATTERN =
  /data:[a-z0-9.+-]+\/[a-z0-9.+-]+(?:;[a-z0-9=.-]+)*;base64,[A-Za-z0-9+/=]+/gi;
const MEDIA_JSON_PATTERN =
  /(["']?(?:image|images|audio|video|frame|frames|inlineData|inline_data|data|sdp|base64|offer_sdp|answer_sdp)["']?\s*:\s*["']?)[^"'\s,}\]]+/gi;
const AUTH_SCHEME_PATTERN = /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi;
const SECRET_ASSIGNMENT_PATTERN =
  /((?:["']?(?:api[_-]?key|x-goog-api-key|authorization|cookie|set-cookie|access[_-]?token|refresh[_-]?token|id[_-]?token|token|secret|password)["']?)\s*[:=]\s*["']?)[^"'\s,;}\]&#]+/gi;
const QUERY_SECRET_PATTERN =
  /([?&](?:key|api[_-]?key|x-goog-api-key|token|access[_-]?token|refresh[_-]?token|id[_-]?token|auth|authorization|secret|password|passwd|signature|sig|code|client[_-]?secret)=)[^&#\s]+/gi;
const GOOGLE_KEY_PATTERN = /(?:AIza|AQ\.)[0-9A-Za-z_.-]{20,}/g;
const JWT_PATTERN = /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;
const PREFIXED_KEY_PATTERN = /\b(?:sk|pk)-[A-Za-z0-9_-]{12,}\b/g;
const JPEG_BASE64_PATTERN = /\/9j\/[A-Za-z0-9+/]{16,}={0,2}/g;
const PADDED_BASE64_PATTERN = /[A-Za-z0-9+/]{12,}={1,2}/g;
const LONG_BASE64_PATTERN = /[A-Za-z0-9+/]{32,}={0,2}/g;

function normalizeKey(key: string): string {
  return key.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

function isSensitiveQueryKey(key: string): boolean {
  return SENSITIVE_QUERY_KEYS.has(normalizeKey(key));
}

function sortedSecrets(secrets: readonly string[]): string[] {
  const unique = new Set<string>();

  for (const secret of secrets) {
    if (secret.length >= MINIMUM_SECRET_LENGTH) {
      unique.add(secret);
    }
  }

  return [...unique].toSorted((left, right) => right.length - left.length);
}

export function redactText(text: string, secrets: readonly string[] = []): string {
  let redacted = text;

  for (const secret of sortedSecrets(secrets)) {
    redacted = redacted.split(secret).join(REDACTED_SECRET);
  }

  if (SDP_PATTERN.test(redacted)) {
    return REDACTED_SDP;
  }

  redacted = redacted.replace(DATA_URL_PATTERN, REDACTED_MEDIA);
  redacted = redacted.replace(MEDIA_JSON_PATTERN, `$1${REDACTED_MEDIA}`);
  redacted = redacted.replace(AUTH_SCHEME_PATTERN, `$1 ${REDACTED_SECRET}`);
  redacted = redacted.replace(QUERY_SECRET_PATTERN, `$1${REDACTED_SECRET}`);
  redacted = redacted.replace(SECRET_ASSIGNMENT_PATTERN, `$1${REDACTED_SECRET}`);
  redacted = redacted.replace(GOOGLE_KEY_PATTERN, REDACTED_SECRET);
  redacted = redacted.replace(JWT_PATTERN, REDACTED_SECRET);
  redacted = redacted.replace(PREFIXED_KEY_PATTERN, REDACTED_SECRET);
  redacted = redacted.replace(JPEG_BASE64_PATTERN, REDACTED_BASE64);
  redacted = redacted.replace(PADDED_BASE64_PATTERN, REDACTED_BASE64);
  redacted = redacted.replace(LONG_BASE64_PATTERN, REDACTED_BASE64);

  return redacted;
}

export function redactUrl(url: string, secrets: readonly string[] = []): string {
  try {
    const parsed = new URL(url);

    if (parsed.username.length > 0 || parsed.password.length > 0) {
      parsed.username = REDACTED_QUERY_VALUE;
      parsed.password = REDACTED_QUERY_VALUE;
    }

    for (const key of new Set(parsed.searchParams.keys())) {
      if (isSensitiveQueryKey(key)) {
        parsed.searchParams.set(key, REDACTED_QUERY_VALUE);
        continue;
      }

      const values = parsed.searchParams.getAll(key);
      parsed.searchParams.delete(key);

      for (const entry of values) {
        parsed.searchParams.append(key, redactText(entry, secrets));
      }
    }

    if (parsed.hash.length > 0) {
      parsed.hash = redactText(parsed.hash, secrets);
    }

    return redactText(parsed.toString(), secrets);
  } catch {
    return redactText(url, secrets);
  }
}

export function redactError(error: Error, secrets: readonly string[] = []): LogFields {
  return {
    name: redactText(error.name, secrets),
    message: redactText(error.message, secrets),
  };
}

export function redactFields(fields: LogFields, secrets: readonly string[] = []): LogFields {
  return sanitizeObject(fields, secrets, 0);
}

function sanitizeObject(object: LogFields, secrets: readonly string[], depth: number): LogFields {
  const sanitized: { [key: string]: LogValue } = {};

  for (const [key, value] of Object.entries(object)) {
    const normalizedKey = normalizeKey(key);

    if (SECRET_KEYS.has(normalizedKey)) {
      sanitized[key] = REDACTED_SECRET;
      continue;
    }

    if (PRIVATE_KEYS.has(normalizedKey)) {
      sanitized[key] = REDACTED;
      continue;
    }

    if (MEDIA_KEYS.has(normalizedKey)) {
      sanitized[key] = REDACTED_MEDIA;
      continue;
    }

    if (normalizedKey === "url" && isStringValue(value)) {
      sanitized[key] = redactUrl(value, secrets);
      continue;
    }

    sanitized[key] = sanitizeValue(value, secrets, depth + 1);
  }

  return sanitized;
}

function sanitizeValue(value: LogValue, secrets: readonly string[], depth: number): LogValue {
  if (depth > MAXIMUM_DEPTH) {
    return REDACTED_TRUNCATED;
  }

  if (value === null || value === undefined) {
    return null;
  }

  if (value instanceof Error) {
    return redactError(value, secrets);
  }

  if (isArrayValue(value)) {
    return value.map((entry) => sanitizeValue(entry, secrets, depth + 1));
  }

  if (isStringValue(value)) {
    return redactText(value, secrets);
  }

  if (isNumberValue(value) || isBooleanValue(value)) {
    return value;
  }

  return sanitizeObject(value, secrets, depth);
}

function isArrayValue(value: LogValue): value is readonly LogValue[] {
  return Array.isArray(value);
}

function isStringValue(value: LogValue): value is string {
  return Object.prototype.toString.call(value) === "[object String]";
}

function isNumberValue(value: LogValue): value is number {
  return Object.prototype.toString.call(value) === "[object Number]";
}

function isBooleanValue(value: LogValue): value is boolean {
  return Object.prototype.toString.call(value) === "[object Boolean]";
}
