// Keep the browser's focus trap, Escape handling and return to the opener.
export function decide(
  message: string,
  accept = "Потвърди",
  title = "Потвърждение",
  information = false,
) {
  return new Promise<boolean>((resolve) => {
    if (document.querySelector(".decision[open]")) return resolve(false);
    const dialog = document.createElement("dialog");
    dialog.className = "decision";
    dialog.setAttribute("aria-labelledby", "decision-title");
    dialog.setAttribute("aria-describedby", "decision-message");
    const name = document.createElement("small");
    name.textContent = "Детски център · Кюстендил";
    const heading = document.createElement("h2");
    heading.textContent = title;
    heading.id = "decision-title";
    const body = document.createElement("p");
    body.textContent = message;
    body.id = "decision-message";
    const controls = document.createElement("div");
    for (const answer of information ? [true] : [false, true]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = answer ? "decision-yes" : "decision-no";
      btn.textContent = answer ? accept : "Назад";
      btn.onclick = () => dialog.close(answer ? "yes" : "no");
      controls.append(btn);
    }
    dialog.append(name, heading, body, controls);
    dialog.onclose = () => {
      dialog.remove();
      resolve(dialog.returnValue === "yes");
    };
    dialog.onclick = (e) => {
      if (e.target === dialog) {
        const b = dialog.getBoundingClientRect();
        if (
          e.clientX < b.left ||
          e.clientX > b.right ||
          e.clientY < b.top ||
          e.clientY > b.bottom
        )
          dialog.close();
      }
    };
    document.body.append(dialog);
    dialog.showModal();
  });
}
export function inform(message: string) {
  return decide(message, "Разбрах", "Важно", true);
}
