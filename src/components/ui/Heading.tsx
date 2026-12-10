import type { HTMLAttributes } from "react";

export function Heading({
  as: Tag = "h1",
  className = "",
  ...props
}: HTMLAttributes<HTMLHeadingElement> & { as?: "h1" | "h2" | "h3" }) {
  return <Tag className={`font-display text-4xl leading-[1.2] text-plum ${className}`} {...props} />;
}
