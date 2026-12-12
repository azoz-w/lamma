export const ZIP_BATCH_SIZE = 150;

export function chunk<T>(items: readonly T[], size = ZIP_BATCH_SIZE): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** File name of zip part `i` (1-based) of `n`; a single zip has no suffix. */
export function zipFileName(slug: string, i: number, n: number): string {
  return n <= 1 ? `lamma-${slug}.zip` : `lamma-${slug}-${i}-of-${n}.zip`;
}
