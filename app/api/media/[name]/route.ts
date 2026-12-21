import { readMedia } from "../../../../lib/media";
import { transact } from "../../../../lib/db";
import { exposed } from "../../../../lib/model";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  try {
    const { name } = await params;
    const path = "/api/media/" + name;
    const visible = await transact(
      async ({ rows }) =>
        rows.some(
          (r) =>
            !r.hidden &&
            (r.image === path || r.logo === path) &&
            (r.kind !== "item" ||
              rows.some((c) => c.id === r.category && !c.hidden)),
        ),
      false,
      exposed,
    );
    if (!visible) throw Error();
    return new Response(await readMedia(name), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, max-age=60",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
