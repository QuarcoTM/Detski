export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const endpoint = process.env.NEXT_PUBLIC_DETSKI_API || "";
export function sitePath(path: string) {
  if (!basePath || !path.startsWith("/")) return path;
  const url = new URL(path, "https://example.invalid");
  return basePath + url.pathname.replace(/\/?$/, "/") + url.search + url.hash;
}
export function imagePath(path: string) {
  if (["/play.webp", "/party.webp", "/kitchen.webp"].includes(path))
    path += "?interiors";
  if (path === "/rooms.webp") path += "?open-slide";
  if (!basePath || !path?.startsWith("/")) return path;
  return path.startsWith("/api/media/")
    ? endpoint + "?media=" + encodeURIComponent(path.slice(11))
    : basePath + "/public" + path;
}
export async function siteFetch(path: string, options: RequestInit) {
  if (!endpoint) return fetch(path, options);
  const headers = new Headers(options.headers);
  const token = sessionStorage.getItem("detski.session");
  if (token) headers.set("x-detski-session", token);
  if (options.body instanceof File) {
    const image = await createImageBitmap(options.body);
    const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = image.width * scale;
    canvas.height = image.height * scale;
    canvas
      .getContext("2d")!
      .drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.87),
    );
    if (!blob) throw Error("Неподдържан формат.");
    options.body = blob;
    headers.set("content-type", "image/webp");
  }
  return fetch(endpoint, { ...options, headers, credentials: "omit" });
}
