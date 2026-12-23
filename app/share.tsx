import { useState } from "react";
import { Share2, Check } from "lucide-react";
import { sitePath, imagePath } from "../lib/site-path";

export function ShareSite({ name }: { name: string }) {
  const [manual, set] = useState("");
  const [copied, mark] = useState(false);
  const url = () => new URL(sitePath("/"), location.origin).href;
  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      mark(true);
      setTimeout(() => mark(false), 3000);
    } catch {
      set(url());
    }
  }
  return (
    <div className="share-site">
      <button
        type="button"
        onClick={async () => {
          const data = { title: name + " · Кюстендил", url: url() };
          if (navigator.share) {
            try {
              await navigator.share(data);
              return;
            } catch (e) {
              if ((e as Error).name === "AbortError") return;
            }
          }
          set(data.url);
        }}
      >
        {copied ? <Check size={18} /> : <Share2 size={18} />}
        {copied ? "Линкът е копиран" : "Сподели сайта"}
      </button>
      {manual && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          className="decision share-window"
          aria-label="Сподели сайта"
          onClose={() => set("")}
        >
          <img
            src={imagePath("/kyustendil.jpg")}
            alt="Детски център в Кюстендил"
          />
          <h2>Сподели сайта</h2>
          <p>
            Копирайте линка и го изпратете във Viber, Messenger или друг чат.
          </p>
          <input
            readOnly
            aria-label="Адрес на сайта"
            value={manual}
            onFocus={(e) => e.target.select()}
          />
          <div>
            <button
              type="button"
              className="decision-no"
              onClick={() => set("")}
            >
              Затвори
            </button>
            <button
              type="button"
              className="decision-yes"
              onClick={async (e) => {
                const input = e.currentTarget
                  .closest("dialog")
                  ?.querySelector("input");
                await copy();
                input?.focus();
                input?.select();
              }}
            >
              {copied ? "Копирано" : "Копирай"}
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
