import { ArrowRight, Home } from "lucide-react";
import { imagePath, sitePath } from "../lib/site-path";

export default function Missing() {
  return (
    <main className="lost">
      <a className="lost-brand" href={sitePath("/")}>
        Детски център <span>Кюстендил</span>
      </a>
      <div className="lost-number" aria-label="Грешка 404">
        4<img src={imagePath("/bear.svg")} alt="0" />4
      </div>
      <h1>Май се изгубихме!</h1>
      <p>Тази страница липсва. Да се върнем към играта?</p>
      <div>
        <a className="btn yellow" href={sitePath("/")}>
          <Home size={18} />
          Към началото
        </a>
        <a className="more" href={sitePath("/zones")}>
          Детски зони <ArrowRight size={19} />
        </a>
      </div>
      <img className="lost-valley" alt="" src={imagePath("/valley.svg")} />
    </main>
  );
}
