/* Chevrons, drawn rather than typed: glyphs render at different weights across the Persian font stack. */

type IconProps = { className?: string; size?: number };

const base = (size: number, className?: string) => ({
  className: className ? `icon ${className}` : "icon",
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false,
});

/** Points left: forward in a right-to-left page. Same shape as the gallery chevrons. */
export function ChevronIcon({ className, size = 15 }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

/** A link that leaves the site: the chevron turned to the corner. */
export function ExternalIcon({ className, size = 14 }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M8 6h10v10" />
    </svg>
  );
}
