export function KeyClashLogoMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect x="1" y="2" width="30" height="29" rx="4" fill="#8A2E00" />
      <polygon points="2,6 6,4 6,22 2,27" fill="#CC4400" />
      <polygon points="30,6 26,4 26,22 30,27" fill="#B33B00" />
      <polygon points="2,27 6,22 26,22 30,27" fill="#7A2800" />
      <rect
        x="6"
        y="4"
        width="20"
        height="18"
        rx="2.5"
        fill="#FF5500"
        stroke="#FF7733"
        strokeWidth="1"
      />
      <path
        d="M12.5 8V18M12.5 13L19 8M15 11L19.5 18"
        stroke="#191A18"
        strokeWidth="2.4"
        strokeLinecap="square"
        fill="none"
      />
    </svg>
  );
}
