export function browserFetch(url: string, options: RequestInit): Promise<Response> {
  return fetch(url, options);
}
