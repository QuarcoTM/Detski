import { renderToString } from "react-dom/server";
import Client from "../../app/client";
import { seed } from "../../lib/seed";
export const landingRows = seed.filter((r) =>
  ["site", "legal", "zone"].includes(r.kind),
);
export function prerender(path, title) {
  const [route, id] = (path || "home").split("/");
  return renderToString(
    <Client
      route={route}
      id={id}
      rows={landingRows}
      pendingTitle={path ? title : undefined}
    />,
  );
}

import Missing from "../../app/not-found";
export const renderMissing=()=>renderToString(<Missing/>);
