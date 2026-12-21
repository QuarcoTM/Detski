import jsQR from "jsqr";
export async function scan(file: File) {
  const source = await createImageBitmap(file);
  const surface = document.createElement("canvas");
  const scale = Math.min(1, 1800 / Math.max(source.width, source.height));
  surface.width = source.width * scale;
  surface.height = source.height * scale;
  const ctx = surface.getContext("2d")!;
  ctx.drawImage(source, 0, 0, surface.width, surface.height);
  source.close();
  const frame = ctx.getImageData(0, 0, surface.width, surface.height);
  const result = jsQR(frame.data, frame.width, frame.height);
  if (!result || !/^[-a-f0-9]{36}$/.test(result.data)) throw Error();
  return result.data;
}
