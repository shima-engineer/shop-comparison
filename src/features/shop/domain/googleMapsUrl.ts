// Google Maps URLs の検索形式で口コミを確認するリンクを作る（SP2・要件F7。APIキー不要）
export function buildGoogleMapsSearchUrl(
  name: string,
  address: string | null,
): string {
  const query = address ? `${name} ${address}` : name;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
