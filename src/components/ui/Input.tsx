import type { InputHTMLAttributes, LabelHTMLAttributes } from "react";

export function Label({ className = "", ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={`text-sm font-semibold ${className}`} {...props} />;
}

export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`min-h-[52px] w-full rounded-xl border-[1.5px] border-input-line bg-white px-3.5 text-base outline-none focus:border-plum ${className}`}
      {...props}
    />
  );
}
