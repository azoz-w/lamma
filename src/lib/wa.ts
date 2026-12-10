/** https://wa.me link with a prefilled message. */
export function waLink(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function inviteUrl(origin: string, code: string): string {
  return `${origin.replace(/\/+$/, "")}/i/${code}`;
}
