import type { Lang } from "./books";

const cache = new Map<string, Promise<string[][]>>();

export function loadBook(lang: Lang, bookId: string): Promise<string[][]> {
  const key = `${lang}/${bookId}`;
  let promise = cache.get(key);
  if (!promise) {
    promise = fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/bible/${key}.json`).then((res) => {
      if (!res.ok) throw new Error(`Failed to load ${key}`);
      return res.json() as Promise<string[][]>;
    });
    promise.catch(() => cache.delete(key));
    cache.set(key, promise);
  }
  return promise;
}
