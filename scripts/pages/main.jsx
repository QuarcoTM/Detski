import { createRoot } from "react-dom/client";
import Client from "../../app/client";
import { api } from "../../app/flows";
import { basePath, sitePath } from "../../lib/site-path";
const root = createRoot(document.getElementById("app"));
async function openPage() {
  const [route = "home", id] = location.pathname
    .slice(basePath.length)
    .split("/")
    .filter(Boolean);
  if (route === "admin") {
    const result = await api("profile");
    if (!result.current?.role) {
      location.replace(sitePath("/profile?admin=1"));
      return;
    }
  }
  const rows = await api("catalog");
  const site = rows.find((x) => x.kind === "site");
  if (
    ["zone", "legal"].includes(route) &&
    !rows.some((x) => x.kind === route && x.id === id)
  )
    throw Error();
  document.title = document.title.replace("Лъчи", site.name);
  root.render(<Client rows={rows} route={route} id={id} />);
  if (["#zones", "#prices", "#contacts"].includes(location.hash))
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        document.querySelector(location.hash)?.scrollIntoView(),
      ),
    );
}
openPage().catch(() =>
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
  ),
);
