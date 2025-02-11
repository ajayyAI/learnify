export const Courses = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {/* Base book shape */}
      <path
        d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"
        fill="#333337"
      />

      {/* Book spine – converted from "M12 7v14" */}
      <rect x="11.5" y="7" width="1" height="14" fill="#7A7775" />

      {/* Left page “text” lines, converted from "M6 8h2" and "M6 12h2" */}
      <rect x="6" y="8" width="2" height="1" fill="#7A7775" />
      <rect x="6" y="12" width="2" height="1" fill="#7A7775" />

      {/* Right page “text” lines, converted from "M16 8h2" and "M16 12h2" */}
      <rect x="16" y="8" width="2" height="1" fill="#7A7775" />
      <rect x="16" y="12" width="2" height="1" fill="#7A7775" />
    </svg>
  );
};
