import { renderToStaticMarkup } from "react-dom/server";
import Client from "../../app/client";
import { seed } from "../../lib/seed";
export const landingRows = seed.filter(
  (r) => r.kind === "site" || r.kind === "legal",
);
export function prerender(path, title) {
  const [route, id] = (path || "home").split("/");
  return renderToStaticMarkup(
    <Client
      route={route}
      id={id}
      rows={landingRows}
      pendingTitle={path ? title : undefined}
    />,
  );
}
