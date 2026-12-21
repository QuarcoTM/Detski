import { renderToStaticMarkup } from "react-dom/server";
import Client from "../../app/client";
import { seed } from "../../lib/seed";
export const landingRows = seed.filter(
  (r) => r.kind === "site" || r.kind === "legal",
);
export const html = renderToStaticMarkup(
  <Client route="home" rows={landingRows} />,
);
