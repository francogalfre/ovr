export type PrefetchRequest = {
  fetch: (path: string, options: { priority: "low" }) => Promise<Pick<Response, "arrayBuffer">>;
  paths: readonly string[];
};

export function createPrefetch({ fetch, paths }: PrefetchRequest): () => void {
  let isStarted = false;

  async function download(path: string): Promise<void> {
    const response = await fetch(path, { priority: "low" });

    await response.arrayBuffer();
  }

  return function prefetch(): void {
    if (isStarted) {
      return;
    }

    isStarted = true;
    void Promise.all(paths.map(download)).catch(() => {
      isStarted = false;
    });
  };
}
