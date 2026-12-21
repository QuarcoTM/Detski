export function Valley() {
  return (
    <div className="valley">
      <svg
        aria-hidden="true"
        focusable="false"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 1600 162"
        preserveAspectRatio="none"
      >
        <defs>
          <g id="fir-tree">
            <path d="M-3 0L-2-26 3-27 4 0" fill="#254e43" />
            <path
              d="M-4-84Q0-95 5-84L20-53Q22-49 14-50L11-50 26-28Q30-19 16-21L-20-20Q-31-20-25-30L-11-51Q-23-47-19-56Z"
              fill="currentColor"
            />
            <path
              d="M0-60L1-20M-9-43L0-35 9-44"
              fill="none"
              stroke="#18473e"
              strokeWidth="3"
              strokeLinecap="round"
              opacity=".58"
            />
          </g>
          <g id="oak">
            <path
              d="M-26-48Q-33-83-9-97Q16-110 27-68Q42-21 1-24Q-24-21-26-48"
              fill="currentColor"
            />
            <path
              d="M0 0L-1-71M-12-58L0-42 12-55"
              stroke="#28594c"
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
            />
          </g>
          <g id="bush">
            <path
              d="M0 0C-8-30 30-45 38-17C42-34 61-32 64-16Q83-29 85 0Z"
              fill="currentColor"
            />
          </g>
        </defs>
        <circle className="sunrise" cx="366" cy="114" r="54" fill="#ffca55" />
        <path
          d="M0 86Q122 23 265 86T530 86Q650 33 831 100T1196 100Q1388 26 1600 78V162H0"
          fill="#d2e6ce"
        />
        <path
          d="M0 114Q109 62 335 102T640 111Q826 69 1023 108T1361 91Q1491 39 1600 81V162H0"
          fill="#90be9c"
        />
        <g color="#5e9f81">
          <use href="#fir-tree" transform="translate(57 124) scale(.8)" />
          <use href="#fir-tree" transform="translate(155 118) scale(1.09)" />
          <use href="#fir-tree" transform="translate(240 126) scale(.77)" />
          <use href="#oak" transform="translate(1459 100) scale(.77)" />
          <use href="#fir-tree" transform="translate(1566 104) scale(.9)" />
          <use href="#fir-tree" transform="translate(1020 131) scale(.6)" />
        </g>
        <path
          d="M0 112Q155 54 408 125T805 122Q961 79 1174 123T1600 90V162H0"
          fill="#55937a"
        />
        <g color="#31745d">
          <use href="#fir-tree" transform="translate(97 133) scale(1.3)" />
          <use href="#oak" transform="translate(200 131) scale(.87)" />
          <use href="#fir-tree" transform="translate(977 143) scale(.98)" />
          <use href="#bush" transform="translate(884 143)" />
          <use href="#fir-tree" transform="translate(1386 124) scale(.9)" />
          <use href="#fir-tree" transform="translate(1516 119) scale(1.23)" />
          <use href="#bush" transform="translate(370 151) scale(.8)" />
        </g>
        <g transform="translate(1240 76) rotate(-4)">
          <path
            d="M33 8V-53"
            fill="none"
            stroke="#275b50"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            className="pennant"
            d="M34-52Q50-60 67-47L54-42 65-34Q49-42 34-34"
            fill="#f77150"
          />
          <path d="M0 0L32-29 70 0V70H1" fill="#ffdf92" />
          <path
            d="M-5 3L32-30 74 1"
            stroke="#d96948"
            strokeWidth="10"
            strokeLinejoin="round"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M12 70V31a10 10 0 0 1 20 0V70" fill="#95593d" />
          <rect x="43" y="16" width="17" height="19" rx="4" fill="#fffbeb" />
          <path d="M51 16V35M43 25H60" stroke="#dfae60" strokeWidth="2.5" />
          <circle cx="33" cy="-4" r="6" fill="#fff8d7" />
        </g>
        <g stroke="#437c6b" fill="none" strokeWidth="4" strokeLinecap="round">
          <path
            className="swallow"
            d="M470 48q12-1 16 9 3-12 17-15M514 24q9-2 12 6 4-9 12-10"
          />
          <path className="swallow far" d="M1114 61q8-1 11 6 4-8 12-9" />
        </g>
        <path
          d="M0 113C230 70 296 156 504 144S726 111 890 125S1064 158 1260 124S1490 90 1600 107V164H0Z"
          fill="#143f38"
        />
        <g color="#143f38">
          <use href="#bush" transform="translate(-16 124)" />
          <use href="#bush" transform="translate(220 134) scale(.82)" />
          <use href="#bush" transform="translate(1165 139) scale(.85)" />
          <use href="#bush" transform="translate(1306 121) scale(.75)" />
          <use href="#bush" transform="translate(1516 111)" />
        </g>
      </svg>
    </div>
  );
}
