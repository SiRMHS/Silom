/* Drawn rather than typed: arrow glyphs render at different weights across the Persian font stack. */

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

/** Points left: forward in a right-to-left page. */
export function ArrowIcon({ className, size = 16 }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M19 12H5M11 18l-6-6 6-6" />
    </svg>
  );
}

/** A link that leaves the site. */
export function ExternalIcon({ className, size = 15 }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M17 7L7 17M8 7h9v9" />
    </svg>
  );
}
