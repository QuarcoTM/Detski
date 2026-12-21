import { createClient } from "@supabase/supabase-js";
import { remoteFetch, viaGateway } from "./gateway";
import fs from "node:fs/promises";
import path from "node:path";
const local = path.resolve(process.env.MEDIA_DIR || ".data-media");
const url = process.env.SUPABASE_URL,
  key = process.env.SUPABASE_SECRET_KEY;
const bucket = () => createClient(url!, key!).storage.from("center-media");
export async function uploadMedia(image: Buffer) {
  const name = crypto.randomUUID() + ".webp";
  if (viaGateway()) {
    const res = await remoteFetch(new Uint8Array(image), name, true);
    if (!res.ok) throw Error("Storage");
  } else if (key && url) {
    const { error } = await bucket().upload(name, image, {
      contentType: "image/webp",
    });
    if (error) throw error;
  } else if (process.env.LOCAL_MODE && !process.env.DATABASE_URL) {
    await fs.mkdir(local, { recursive: true });
    await fs.writeFile(path.join(local, name), image, { flag: "wx" });
  } else throw Error("Storage");
  return "/api/media/" + name;
}
export async function readMedia(name: string) {
  if (!/^[a-f0-9-]{36}\.webp$/.test(name)) throw Error();
  if (viaGateway()) {
    const res = await remoteFetch("{}", name);
    if (!res.ok) throw Error();
    return res.arrayBuffer();
  }
  if (key && url) {
    const { data, error } = await bucket().download(name);
    if (error) throw error;
    return data.arrayBuffer();
  }
  if (!process.env.LOCAL_MODE || process.env.DATABASE_URL) throw Error();
  return new Uint8Array(await fs.readFile(path.join(local, name)));
}
