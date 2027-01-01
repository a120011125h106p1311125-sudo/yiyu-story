// Asset loading: each file fetched exactly once, real byte progress.
// Priority assets (town + player sheet) gate entry; the rest stream in after
// and their entities stay hidden until the real image arrives (no placeholders).
const cache = new Map();

export function loadImage(url, onBytes) {
  if (cache.has(url)) return cache.get(url);
  const p = (async () => {
    const res = await fetch(url, { priority: "high" });
    if (!res.ok) throw new Error(`${url} ${res.status}`);
    const total = Number(res.headers.get("content-length")) || 0;
    const reader = res.body.getReader();
    const chunks = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      onBytes?.(got, total);
    }
    const blob = new Blob(chunks, { type: "image/webp" });
    return await createImageBitmap(blob);
  })();
  cache.set(url, p);
  return p;
}

export async function loadPriority(urls, onProgress) {
  const state = new Map(urls.map((u) => [u, { got: 0, total: 0 }]));
  const report = () => {
    let got = 0, total = 0;
    for (const s of state.values()) { got += s.got; total += s.total; }
    onProgress(total ? got / total : 0);
  };
  const imgs = await Promise.all(urls.map((u) =>
    loadImage(u, (got, total) => { state.set(u, { got, total }); report(); })));
  onProgress(1);
  return Object.fromEntries(urls.map((u, i) => [u, imgs[i]]));
}
