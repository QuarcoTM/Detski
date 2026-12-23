import { ChartColumn } from "lucide-react";
import { birthdayMonths } from "../lib/party-report";
import { money, Rows } from "../lib/model";

export function PartyMonths({ rows }: { rows: Rows }) {
  const months = birthdayMonths(rows);
  return (
    <details className="party-months">
      <summary>
        <ChartColumn size={20} /> Сравнение с миналия месец
      </summary>
      <table>
        <thead>
          <tr>
            <th scope="col">Показател</th>
            {months.map((m) => (
              <th key={m.month} scope="col">
                {new Date(m.month + "-01T12:00Z").toLocaleDateString("bg-BG", {
                  month: "short",
                  year: "numeric",
                  timeZone: "UTC",
                })}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(["count", "kids", "revenue"] as const).map((field, i) => (
            <tr key={field}>
              <th scope="row">{["Празници", "Деца", "Приходи"][i]}</th>
              {months.map((m) => (
                <td key={m.month}>{i === 2 ? money(m.revenue) : m[field]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <small>
        Текущият месец е до днес. Броим приключените празници и децата в тях.
        Приходите са по дата на плащане, с включени капара и приспаднати върнати
        суми.
      </small>
    </details>
  );
}
