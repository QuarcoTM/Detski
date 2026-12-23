import { inform } from "./decision";
import { Phone, X } from "lucide-react";

const messageId = "call-availability";
const message = "Все още няма обявен телефонен номер.";

export function CallButton({
  phone,
  showNumber = false,
}: {
  phone?: string;
  showNumber?: boolean;
}) {
  const number = phone?.replace(/[\s().-]/g, "") || "";
  const icon = <Phone aria-hidden="true" size={18} />;
  if (/^\+?\d{7,15}$/.test(number)) {
    return (
      <a className="call" href={"tel:" + number} aria-label={"Набери " + phone}>
        {icon}Набери{showNumber && <span>{phone}</span>}
      </a>
    );
  }
  return (
    <button
      type="button"
      className="call"
      popoverTarget={messageId}
      onClick={() => {
        if (!("showPopover" in HTMLElement.prototype)) void inform(message);
      }}
    >
      {icon}Набери
    </button>
  );
}

export function CallNotice() {
  return (
    <div id={messageId} className="call-note" popover="auto" role="status">
      <Phone aria-hidden="true" size={20} />
      {message}
      <button
        type="button"
        aria-label="Затвори съобщението"
        popoverTarget={messageId}
        popoverTargetAction="hide"
      >
        <X size={20} />
      </button>
    </div>
  );
}
