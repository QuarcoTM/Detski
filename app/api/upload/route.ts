import { identity } from "../../../lib/service";
import { rights } from "../../../lib/model";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
export async function POST(req: Request) {
  try {
    const e = process.env;
    if (
      !e.SITE_URL ||
      req.headers.get("origin") !== e.SITE_URL ||
      !rights((await identity())?.role || "").includes("site") ||
      !e.SUPABASE_SECRET_KEY ||
      !e.SUPABASE_URL ||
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
    const bucket = createClient(
      e.SUPABASE_URL,
      e.SUPABASE_SECRET_KEY,
    ).storage.from("center-media");
    const path = crypto.randomUUID() + ".webp";
    const { error } = await bucket.upload(path, image, {
      contentType: "image/webp",
    });
    if (error) throw error;
    return Response.json({ url: bucket.getPublicUrl(path).data.publicUrl });
  } catch {
    return Response.json({ error: "Неуспешно качване" }, { status: 400 });
  }
}
