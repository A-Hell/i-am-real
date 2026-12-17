export function splitText(text: string, limit: number): string[] {
  const pages: string[] = [];
  let rest = text;
  while (rest.length > limit) {
    const boundary = rest.slice(0, limit + 1).search(/\s\S*$/u);
    const end = boundary > limit / 2 ? boundary : limit;
    pages.push(rest.slice(0, end));
    rest = rest.slice(end).trimStart();
  }
  pages.push(rest);
  return pages;
}

export function paginate<T>(items: readonly T[], count: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / count) }, (_, page) => items.slice(page * count, (page + 1) * count));
}
