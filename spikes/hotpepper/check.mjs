// ホットペッパーグルメAPI 技術検証スクリプト（本番コードではない）
// 使い方: HOTPEPPER_API_KEY=xxxx node check.mjs
// 必要: Node.js 18以上（標準の fetch を使用。追加パッケージ不要）
// APIキーは表示・保存しない。出力をそのまま貼り付けて共有してください。

const KEY = process.env.HOTPEPPER_API_KEY;
if (!KEY) { console.error('環境変数 HOTPEPPER_API_KEY を設定してください'); process.exit(1); }
const BASE = 'https://webservice.recruit.co.jp/hotpepper';

async function call(path, params) {
  const url = new URL(`${BASE}/${path}/v1/`);
  for (const [k, v] of Object.entries({ ...params, key: KEY, format: 'json' })) url.searchParams.set(k, String(v));
  const t0 = Date.now();
  const res = await fetch(url);
  const ms = Date.now() - t0;
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = null; }
  return { status: res.status, ms, results: json?.results ?? null, raw: json ? undefined : text.slice(0, 200) };
}
const out = (title, obj) => console.log(`\n=== ${title} ===\n` + (typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2)));
const count = (arr, f) => arr.reduce((m, x) => { const k = String(f(x) ?? '(なし)'); m[k] = (m[k] || 0) + 1; return m; }, {});

const main = async () => {
  // 1. 大エリア「東京」のコード
  const la = await call('large_area', { keyword: '東京' });
  const tokyo = la.results?.large_area?.[0];
  out('1. 大エリア（東京）', { status: la.status, ms: la.ms, code: tokyo?.code, name: tokyo?.name, error: la.results?.error });
  if (!tokyo) return;

  // 2. 中エリアマスタ（M-01 の一覧の長さ）
  const ma = await call('middle_area', { large_area: tokyo.code });
  const mids = ma.results?.middle_area ?? [];
  out('2. 東京の中エリア', { status: ma.status, ms: ma.ms, 件数: mids.length, 例: mids.slice(0, 40).map(m => `${m.code}:${m.name}`) });

  // 3. ジャンル・予算マスタ
  const ge = await call('genre', {}); const bu = await call('budget', {});
  out('3. マスタ', { ジャンル件数: ge.results?.genre?.length, ジャンル: ge.results?.genre?.map(g => `${g.code}:${g.name}`), 予算: bu.results?.budget?.map(b => `${b.code}:${b.name}`) });

  // 4. グルメサーチ: 中エリア2つ（OR）＋ count=100（最大件数の確認）
  const mid2 = mids.slice(0, 2).map(m => m.code).join(',');
  const gs = await call('gourmet', { middle_area: mid2, count: 100, order: 4 });
  const shops = gs.results?.shop ?? [];
  out('4. グルメサーチ（中エリア2つ, count=100）', { status: gs.status, ms: gs.ms, 中エリア: mid2, results_available: gs.results?.results_available, results_returned: gs.results?.results_returned, error: gs.results?.error });
  if (!shops.length) return;

  // 5. レスポンス項目の有無（電話番号・住所・席数など）
  const s0 = shops[0];
  out('5. 1店目の項目名一覧', Object.keys(s0).join(', '));
  const has = k => shops.filter(s => s[k] !== undefined && s[k] !== '').length + '/' + shops.length;
  out('5b. 主要項目の取得状況（値あり店舗数）', {
    tel: has('tel'), address: has('address'), capacity: has('capacity'), party_capacity: has('party_capacity'),
    open: has('open'), close: has('close'), lunch: has('lunch'), course: has('course'), non_smoking: has('non_smoking'),
    private_room: has('private_room'), free_drink: has('free_drink'), station_name: has('station_name'), access: has('access'),
    'urls.pc': shops.filter(s => s.urls?.pc).length + '/' + shops.length,
    'photo.mobile.l': shops.filter(s => s.photo?.mobile?.l).length + '/' + shops.length,
    'budget.code': shops.filter(s => s.budget?.code).length + '/' + shops.length,
  });
  out('5c. 1店目の主要値', { name: s0.name, address: s0.address, station_name: s0.station_name, genre: s0.genre?.name, budget: s0.budget, capacity: s0.capacity, non_smoking: s0.non_smoking, lunch: s0.lunch, course: s0.course, private_room: s0.private_room, free_drink: s0.free_drink, urls: s0.urls, photo_keys: Object.keys(s0.photo ?? {}) });

  // 6. 値の種類（表示ルール SP2 の確認）
  out('6. 値の分布', { non_smoking: count(shops, s => s.non_smoking), lunch: count(shops, s => s.lunch), course: count(shops, s => s.course), private_room: count(shops, s => s.private_room), free_drink: count(shops, s => s.free_drink) });

  // 7. 営業時間テキストの例（夜営業判定 SP2）
  out('7. 営業時間（open）の例 20件', shops.slice(0, 20).map(s => s.open));

  // 8. 店舗ID一括取得（SP3/SP6/SP7 の前提）
  const ids5 = shops.slice(0, 5).map(s => s.id);
  const byId = await call('gourmet', { id: ids5.join(',') });
  out('8. 店舗ID 5件の一括取得', { status: byId.status, ms: byId.ms, 指定: ids5.length, 返却: byId.results?.results_returned, 全件一致: ids5.every(id => byId.results?.shop?.some(s => s.id === id)), error: byId.results?.error });
  const ids20 = shops.slice(0, 20).map(s => s.id);
  const byId20 = await call('gourmet', { id: ids20.join(','), count: 20 });
  out('8b. 店舗ID 20件の一括取得', { 指定: ids20.length, 返却: byId20.results?.results_returned, error: byId20.results?.error });

  // 9. 絞り込み条件（SP1・F5）
  const base = { middle_area: mid2, count: 1 };
  const avail = async p => (await call('gourmet', { ...base, ...p })).results;
  const r = {};
  for (const [label, p] of Object.entries({ 条件なし: {}, non_smoking: { non_smoking: 1 }, lunch: { lunch: 1 }, course: { course: 1 }, private_room: { private_room: 1 }, free_drink: { free_drink: 1 }, budget: { budget: bu.results?.budget?.[3]?.code } })) {
    const x = await avail(p); r[label] = x?.error ? { error: x.error } : x?.results_available;
  }
  out('9. 絞り込み条件ごとのヒット件数（中エリア2つ）', r);

  // 10. キーワード併用・存在しないID
  const kw = await call('gourmet', { middle_area: mid2, keyword: '駅', count: 1 });
  const bad = await call('gourmet', { id: 'J000000000' });
  out('10. その他', { keyword併用: kw.results?.results_available ?? kw.results?.error, 存在しないID: { returned: bad.results?.results_returned, error: bad.results?.error } });
};
main().catch(e => { console.error('実行エラー:', e.message); process.exit(1); });
