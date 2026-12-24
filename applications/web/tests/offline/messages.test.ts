import { describe, expect, test } from "bun:test";

import { selectOfflineMessage } from "@/offline/messages";

describe("selectOfflineMessage", () => {
  test("keeps the offline line short in Rioplatense Spanish", () => {
    expect(selectOfflineMessage("es-AR")).toBe("Sin conexión. Ovr necesita internet.");
  });

  test("defaults to Spanish for unknown languages", () => {
    expect(selectOfflineMessage("")).toBe("Sin conexión. Ovr necesita internet.");
  });

  test("uses English for English browsers", () => {
    expect(selectOfflineMessage("en-US")).toBe("Offline. Ovr needs internet.");
  });
});
