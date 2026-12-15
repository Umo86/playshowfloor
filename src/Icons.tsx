import React from "react";
const symbol = (path: string) =>
  function Glyph({ size = 21 }: { size?: number }) {
    return (
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={path} />
      </svg>
    );
  };
export const ArrowRight = symbol("M3 12H21L14 5M21 12L14 19");
export const ArrowLeft = symbol("M21 12H3L10 5M3 12L10 19");
export const Play = symbol("M6 3L21 12L6 21Z");
export const Pause = symbol("M6 4H9V20H6ZM15 4H18V20H15Z");
export const FastForward = symbol("M2 5L12 12L2 19ZM12 5L22 12L12 19Z");
export const Users = symbol(
  "M12 8A4 4 0 1 1 4 8A4 4 0 1 1 12 8M2 20V18Q8 10 14 18V20M16 5Q23 9 16 12M17 15Q22 16 22 20",
);
export const Landmark = symbol(
  "M2 9L12 3L22 9ZM6 12V17M12 12V17M18 12V17M3 20H21",
);
export const LayoutGrid = symbol(
  "M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z",
);
export const FolderOpen = symbol("M3 19V4H9L12 7H20V10M3 19H20L22 10H6Z");
export const X = symbol("M5 5L19 19M5 19L19 5");
export const Plus = symbol("M3 12H21M12 3V21");
export const Mail = symbol("M2 5H22V19H2ZM2 6L12 14L22 6");
export const ChevronsRight = symbol("M5 5L12 12L5 19M13 5L20 12L13 19");
export const Check = symbol("M3 13L9 19L21 5");
export const Dices = symbol("M4 3H20V21H4ZM8 8H8.7M12 12H12.7M16 16H16.7");
export const Ticket = symbol(
  "M2 6H22V10Q18 12 22 14V18H2V14Q6 12 2 10ZM15 8V10M15 14V16",
);
export const Building2 = symbol("M3 21V8L12 3L21 8V21ZM8 21V13H16V21M9 9H15");
export const Undo2 = symbol("M3 10L9 4M3 10L9 16M3 10H15Q21 10 21 19");
export const Redo2 = symbol("M21 10L15 4M21 10L15 16M21 10H9Q3 10 3 19");
export const RotateCw = symbol("M20 10A8 8 0 1 0 20 15M20 4V10H14");
export const Copy = symbol("M8 8H21V21H8ZM4 16H3V3H16V5");
export const Trash2 = symbol("M3 6H21M6 6L7 21H17L18 6M9 6V3H15V6M12 10V17");
export const Radio = symbol(
  "M12 12V21M10 11A2 2 0 1 1 14 11A2 2 0 1 1 10 11M7 7Q4 11 7 15M17 7Q20 11 17 15M4 4Q-1 11 4 18M20 4Q25 11 20 18",
);
