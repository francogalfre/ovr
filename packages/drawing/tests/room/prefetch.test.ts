import { describe, expect, test } from "bun:test";

import { createPrefetch } from "@ovr/drawing/room/prefetch";

describe("createPrefetch", () => {
  test("downloads each file once at low priority", async () => {
    const requests: string[] = [];
    const prefetch = createPrefetch({
      paths: ["/one.js", "/two.js"],
      fetch: async (path, { priority }) => {
        requests.push(`${path} ${priority}`);

        return { arrayBuffer: async () => new ArrayBuffer(0) };
      },
    });

    expect(requests).toEqual([]);
    prefetch();
    prefetch();
    await Bun.sleep(0);

    expect(requests).toEqual(["/one.js low", "/two.js low"]);
  });

  test("tries again after a failed download", async () => {
    let attempts = 0;
    const prefetch = createPrefetch({
      paths: ["/one.js"],
      fetch: async () => {
        attempts += 1;
        throw new Error("offline");
      },
    });

    prefetch();
    await Bun.sleep(0);
    prefetch();

    expect(attempts).toBe(2);
  });
});
