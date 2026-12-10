import type { ButtonHTMLAttributes } from "react";

export function Pill({
  selected = false,
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={`min-h-11 rounded-full border-[1.5px] px-4 text-sm font-semibold transition-colors ${
        selected ? "border-plum bg-plum-soft text-ink" : "border-input-line bg-white text-ink"
      } ${className}`}
      {...props}
    />
  );
}
