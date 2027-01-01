export function BrandMark() {
  return (
    <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-primary shrink-0">
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M4 17L2.5 8.5L7.5 12L12 5.5L16.5 12L21.5 8.5L20 17H4Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M5 19.5H19" stroke="#B8925A" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="12" cy="3.2" r="1.2" fill="#B8925A" />
      </svg>
    </span>
  );
}
