"use client";
export default function Fail({ reset }: { reset: () => void }) {
  return (
    <div className="wrap">
      <h2>Не успяхме да заредим страницата.</h2>
      <button className="btn" onClick={reset}>
        Опитай отново
      </button>
    </div>
  );
}
