export function Actor({ index }: { index: number }) {
  return (
    <svg
      viewBox="0 0 190 115"
      aria-hidden="true"
      className="actor-art"
      stroke="#19202b"
      strokeWidth="2.6"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <ellipse
        cx="95"
        cy="102"
        rx="61"
        ry="6"
        fill="#101928"
        opacity=".1"
        stroke="none"
      />
      {index === 0 ? (
        <g>
          <rect
            x="61"
            y="9"
            width="56"
            height="92"
            rx="9"
            fill="#20283b"
            transform="rotate(-9 89 57)"
          />
          <g transform="rotate(-9 85 55)">
            <rect x="57" y="7" width="55" height="92" rx="9" fill="white" />
            <path d="M75 13h17M80 93h10" />
            <rect
              x="65"
              y="22"
              width="39"
              height="42"
              rx="4"
              stroke="none"
              fill="#d5c6ff"
            />
            <path
              d="M75 34l6-3q4 7 9 0l6 3 5 13-6 2-2-7v15H77V42l-2 7-6-2Z"
              fill="#8768de"
              strokeWidth="1.6"
            />
            <path d="M85 36v20" strokeWidth="1.5" />
            <rect x="66" y="73" width="37" height="10" rx="4" fill="#cbfc52" />
          </g>
          <path d="M103 64h37l5 36H99Z" fill="#cefc65" />
          <path d="M112 70v-9a9 9 0 0118 0v9" fill="none" />
          <path d="M116 83l5 5 9-10" fill="none" />
        </g>
      ) : index === 1 ? (
        <g>
          <rect x="49" y="39" width="97" height="61" rx="3" fill="#fff" />
          <rect x="56" y="54" width="41" height="34" rx="2" fill="#c9e7ff" />
          <path d="M63 72l11-11m-5 20 19-19" stroke="white" strokeWidth="4" />
          <rect x="107" y="54" width="27" height="46" fill="#9491f6" />
          <path d="M113 74v6" />
          {Array.from({ length: 6 }, (_, i) => (
            <path
              key={i}
              d={`M${55 + i * 14} 15h14L${43 + (i + 1) * 18} 37v4a9 9 0 01-18 0v-4Z`}
              fill={i % 2 ? "white" : "#92c9ff"}
            />
          ))}
          <path d="M43 37h108M40 101h115" />
          <path d="M104 85l21-10 21 10v16h-42Z" fill="#ffbf83" />
          <path d="M104 85h42m-21 0v16" />
        </g>
      ) : (
        <g>
          <g transform="rotate(-13 95 57)">
            <rect x="43" y="24" width="104" height="68" rx="9" fill="#252c40" />
            <rect x="39" y="19" width="104" height="68" rx="9" fill="#bded55" />
            <rect x="40" y="33" width="102" height="12" fill="#252c40" />
            <rect x="51" y="54" width="18" height="12" rx="3" fill="#fff" />
            <path d="M51 75h12m8 0h12m8 0h12" />
          </g>
          <circle cx="134" cy="78" r="24" fill="white" />
          <path d="M122 78l8 9 15-18" strokeWidth="5" fill="none" />
        </g>
      )}
      <path
        d="M36 17v12m-6-6h12m112 24v10m-5-5h10M28 76l5 5m0-5-5 5"
        strokeWidth="2"
      />
    </svg>
  );
}
