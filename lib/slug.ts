export function slugify(input: string): string {
  const slug = input
    // Expand ligatures/digraphs before NFD so they don't get stripped
    .replace(/[Œœ]/g, "oe")
    .replace(/[Ææ]/g, "ae")
    .replace(/[ẞß]/g, "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "oeuvre";
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export async function uniqueSlug(
  base: string,
  exists: (s: string) => Promise<boolean>,
): Promise<string> {
  const root = slugify(base);
  if (!(await exists(root))) return root;
  let n = 2;
  while (await exists(`${root}-${n}`)) n++;
  return `${root}-${n}`;
}
