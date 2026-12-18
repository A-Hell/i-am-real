export function gameUrl(origin) {
  const url = new URL(origin);
  url.searchParams.set('view', 'game');
  return url.href;
}
