import type { PointFetcher, PointResponse } from "@ovr/contracts/point/schema";

export const API_KEY = "secret-pointing-key";

export const VALID_IMAGE = "AAAA";

export type FakeGateway = {
  fetch: PointFetcher;
  capturedUrls: string[];
  capturedHeaders: Headers[];
  capturedBodies: string[];
};

export type FakeGatewayOptions = {
  answerText: string;
  status: number;
};

export function createFakeGateway(options: FakeGatewayOptions): FakeGateway {
  const capturedUrls: string[] = [];
  const capturedHeaders: Headers[] = [];
  const capturedBodies: string[] = [];

  const fakeFetch: PointFetcher = async (url, requestOptions) => {
    capturedUrls.push(url);
    capturedHeaders.push(new Headers(requestOptions.headers));
    capturedBodies.push(String(requestOptions.body));

    return new Response(
      JSON.stringify({
        candidates: [{ content: { parts: [{ text: options.answerText }] } }],
      }),
      { status: options.status, headers: { "Content-Type": "application/json" } },
    );
  };

  return {
    fetch: fakeFetch,
    capturedUrls,
    capturedHeaders,
    capturedBodies,
  };
}

export function createFailingGateway(error: Error): PointFetcher {
  return async () => {
    throw error;
  };
}

export async function captureError(promise: Promise<PointResponse>): Promise<Error> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof Error) {
      return error;
    }

    return new Error("non error failure");
  }

  return new Error("expected failure");
}
