import { ChevronDown, Minus, Plus, Utensils } from "lucide-react";
import { money, REQUIRED_MENU_FROM, Row, Rows } from "../lib/model";
import { imagePath } from "../lib/site-path";

const samples: Record<string, string> = {
  "Детско меню с мини пица": "pizza",
  "Детско меню с хапки": "bites",
  "Детско меню със сандвич": "sandwich",
  "Детско меню с паста": "pasta",
};

function MealPicture({ item }: { item: Row }) {
  const sample = samples[item.name];
  const src = item.image || (sample && "/meal-" + sample + ".webp");
  return src ? (
    <img alt="" width="76" height="76" src={imagePath(src)} />
  ) : (
    <Utensils aria-hidden="true" />
  );
}

export function PartyMeals({
  items,
  cart,
  kids,
  count,
  change,
}: {
  items: Rows;
  cart: Record<string, number>;
  kids: number;
  count: number;
  change: (cart: Record<string, number>) => void;
}) {
  const remaining = Math.max(0, kids - count);
  const required = kids >= REQUIRED_MENU_FROM;
  const setQty = (id: string, value: number) => {
    if (Number.isInteger(value) && value >= 0 && value <= 200)
      change({ ...cart, [id]: value });
  };
  return (
    <div className="party-meals">
      <p>
        {required
          ? "Изберете поне една порция за всяко дете. Можете да комбинирате различни менюта."
          : "Менюто е по избор. Можете да продължите и без храна."}
      </p>
      <div className="meal-count" role="status">
        <span>Избрани порции</span>
        <b>
          {count} за {kids === 1 ? "1 дете" : kids + " деца"}
        </b>
      </div>
      {!items.length && <p>В момента няма налични детски менюта.</p>}
      <div className="meal-options">
        {items.map((item) => {
          const qty = Number(cart[item.id] || 0);
          const name = item.name.replace(/^Детско меню с(?:ъс)? /i, "");
          return (
            <div
              className="party-meal"
              key={item.id}
              data-selected={qty > 0}
              role="group"
              aria-label={item.name}
            >
              <div className="meal-description">
                <MealPicture item={item} />
                <div>
                  <h3>{name.charAt(0).toUpperCase() + name.slice(1)}</h3>
                  {item.text && <p>{item.text}</p>}
                  {item.allergy && (
                    <details>
                      <summary>
                        Алергени <ChevronDown size={14} />
                      </summary>
                      <p>{item.allergy}</p>
                    </details>
                  )}
                </div>
              </div>
              <div className="meal-choice">
                <div>
                  <b>{money(item.price)}</b>
                  {remaining > 0 ? (
                    <button
                      type="button"
                      className="fill-meals"
                      onClick={() => setQty(item.id, qty + remaining)}
                    >
                      {count ? "Още " + remaining : "За всички"}
                    </button>
                  ) : qty > 0 ? (
                    <button
                      type="button"
                      className="fill-meals"
                      onClick={() => setQty(item.id, 0)}
                    >
                      Изчисти
                    </button>
                  ) : (
                    <span>за порция</span>
                  )}
                </div>
                <div className="portion-control">
                  <button
                    type="button"
                    disabled={!qty}
                    aria-label={"Намали · " + item.name}
                    onClick={() => setQty(item.id, qty - 1)}
                  >
                    <Minus size={18} />
                  </button>
                  <input
                    aria-label={"Порции · " + item.name}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={200}
                    value={qty || ""}
                    placeholder="0"
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) =>
                      setQty(
                        item.id,
                        e.target.value === "" ? 0 : e.target.valueAsNumber,
                      )
                    }
                  />
                  <button
                    type="button"
                    disabled={qty >= 200}
                    aria-label={"Добави · " + item.name}
                    onClick={() => setQty(item.id, qty + 1)}
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {required && remaining > 0 && (
        <p className="meal-remaining" role="status">
          {remaining === 1
            ? "Изберете още 1 порция."
            : "Изберете още " + remaining + " порции."}
        </p>
      )}
    </div>
  );
}
