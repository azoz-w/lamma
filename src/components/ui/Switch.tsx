"use client";

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="flex min-h-11 min-w-11 items-center justify-center"
    >
      <span className={`relative h-7 w-12 rounded-full transition-colors ${checked ? "bg-plum" : "bg-input-line"}`}>
        <span
          className={`absolute top-0.5 size-6 rounded-full bg-white shadow transition-all ${
            checked ? "end-0.5" : "start-0.5"
          }`}
        />
      </span>
    </button>
  );
}
