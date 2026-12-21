import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import Client from "../../app/client";
import { api } from "../../app/flows";
import { basePath, sitePath, endpoint } from "../../lib/site-path";

const root = createRoot(document.getElementById("app"));
const titles = PAGE_TITLES;
const routeOf = (url) =>
  url.pathname.slice(basePath.length).split("/").filter(Boolean).join("/");
let catalog,
  refreshed = 0,
  pending,
  pageKey = 0;

function renderPage() {
  const path = routeOf(location);
  const [route, id] = (path || "home").split("/");
  const site = catalog?.find((x) => x.kind === "site");
  document.title = titles[path] + " | " + (site?.name || "Детски център");
  document.querySelector('link[rel="canonical"]').href =
    location.origin + location.pathname;
  if (
    catalog &&
    ["zone", "legal"].includes(route) &&
    !catalog.some((x) => x.kind === route && x.id === id)
  ) {
    root.render(
      <main className="wrap sub">
        <h2>Страницата не е налична.</h2>
        <a href={sitePath("/")}>Начало</a>
      </main>,
    );
    return;
  }
  root.render(
    <Client
      key={pageKey}
      rows={catalog || LANDING_ROWS}
      route={route}
      id={id}
      pendingTitle={!catalog && path ? titles[path] : undefined}
    />,
  );
}

// Only the public catalog lives in memory. All session and booking requests
// continue to go to the server, including slot and price calculations.
async function updateCatalog() {
  if (pending || Date.now() - refreshed < 30000) return;
  try {
    pending = fetch(endpoint + "?catalog", {
      credentials: "same-origin",
      signal: AbortSignal.timeout(15000),
    });
    const response = await pending;
    if (!response.ok) throw Error();
    const rows = await response.json();
    if (!Array.isArray(rows) || !rows.some((x) => x.kind === "site"))
      throw Error();
    catalog = rows;
    refreshed = Date.now();
    renderPage();
  } catch {
    if (!catalog) showError();
  } finally {
    pending = null;
  }
}
function showError() {
  root.render(
    <main className="wrap sub">
      <h2>Страницата не може да се зареди.</h2>
      <button className="btn" onClick={() => location.reload()}>
        Опитай отново
      </button>
      <a className="more" href={sitePath("/")}>
        Начало
      </a>
    </main>,
  );
}
function navigate(back) {
  pageKey++;
  flushSync(renderPage);
  if (!back) {
    window.scrollTo(0, 0);
    document.querySelector("main")?.focus({ preventScroll: true });
  }
  updateCatalog();
}
if (routeOf(location) === "admin") {
  api("profile")
    .then((result) => {
      if (!result.current?.role) location.replace(sitePath("/profile?admin=1"));
      else updateCatalog();
    })
    .catch(showError);
} else {
  renderPage();
  updateCatalog();
  document.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.metaKey
    )
      return;
    const link = event.target.closest?.("a[href]");
    if (
      !link ||
      link.hasAttribute("download") ||
      (link.target && link.target !== "_self")
    )
      return;
    const target = new URL(link.href);
    if (
      target.origin !== location.origin ||
      !target.pathname.startsWith(basePath + "/")
    )
      return;
    const path = routeOf(target);
    if (path === "admin" || !Object.hasOwn(titles, path)) return;
    event.preventDefault();
    if (target.href !== location.href) history.pushState(null, "", target);
    navigate(false);
  });
  window.addEventListener("popstate", () => navigate(true));
}
