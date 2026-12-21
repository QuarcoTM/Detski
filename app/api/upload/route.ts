import { identity } from "../../../lib/service";
import { rights } from "../../../lib/model";
import { uploadMedia } from "../../../lib/media";
import sharp from "sharp";
export async function POST(req: Request) {
  try {
    const e = process.env;
    if (
      !e.SITE_URL ||
      req.headers.get("origin") !== e.SITE_URL ||
      !rights((await identity())?.role || "").includes("site") ||
      Number(req.headers.get("content-length")) > 4000000
    )
      throw Error();
    const input = await req.arrayBuffer();
    if (
      input.byteLength > 4000000 ||
      !["image/png", "image/jpeg", "image/webp"].includes(
        req.headers.get("content-type") || "",
      )
    )
      throw Error();
    const image = await sharp(input, { limitInputPixels: 24000000 })
      .rotate()
      .resize(1800, 1800, { fit: "inside", withoutEnlargement: true })
      .webp()
      .toBuffer();
    return Response.json({ url: await uploadMedia(image) });
  } catch {
    return Response.json({ error: "Неуспешно качване" }, { status: 400 });
  }
}
