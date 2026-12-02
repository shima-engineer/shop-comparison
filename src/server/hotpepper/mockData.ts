import type { MasterItem, Shop, ShopMasters } from "@/lib/shop";

// HOTPEPPER_MODE=mock 用の固定データ。店名・コード・URLはすべて架空（実際のAPIレスポンスは保存しない。CLAUDE.md 7章）。
// 表示ルール（SP2）の確認に使えるよう、値なし・営業時間の書き方などに幅を持たせている。

// 絞り込みの再現に必要なコードを、アプリ内の店舗型とは分けて持つ
export type MockShop = { shop: Shop; areaCode: string; genreCode: string };

const areas: MasterItem[] = [
  { code: "MA01", name: "渋谷" },
  { code: "MA02", name: "新宿" },
  { code: "MA03", name: "恵比寿・代官山" },
  { code: "MA04", name: "池袋" },
  { code: "MA05", name: "銀座・有楽町" },
  { code: "MA06", name: "上野・浅草" },
  { code: "MA07", name: "吉祥寺（23区外）" },
];

const genres: MasterItem[] = [
  { code: "MG01", name: "居酒屋" },
  { code: "MG02", name: "ダイニングバー・バル" },
  { code: "MG03", name: "和食" },
  { code: "MG04", name: "イタリアン・フレンチ" },
  { code: "MG05", name: "焼肉・ホルモン" },
  { code: "MG06", name: "中華" },
];

const budgets: MasterItem[] = [
  { code: "MB01", name: "～1000円" },
  { code: "MB02", name: "1001～2000円" },
  { code: "MB03", name: "2001～3000円" },
  { code: "MB04", name: "3001～4000円" },
  { code: "MB05", name: "4001～5000円" },
  { code: "MB06", name: "5001～7000円" },
];

export const mockMasters: ShopMasters = { areas, genres, budgets };

function nameOf(list: MasterItem[], code: string): string | null {
  return list.find((item) => item.code === code)?.name ?? null;
}

type ShopSeed = Partial<Shop> &
  Pick<Shop, "id" | "name"> & { areaCode: string; genreCode: string };

function mockShop(
  { areaCode, genreCode, ...seed }: ShopSeed,
  budgetCode: string | null,
): MockShop {
  const shop: Shop = {
    photoUrl: null,
    genreName: nameOf(genres, genreCode),
    budget: budgetCode
      ? { code: budgetCode, name: nameOf(budgets, budgetCode), average: null }
      : null,
    stationName: nameOf(areas, areaCode)?.split("・")[0] ?? null,
    address: "東京都架空区1-2-3",
    access: "架空駅から徒歩3分",
    capacity: 40,
    nonSmoking: "全面禁煙",
    lunch: "なし",
    course: "あり",
    privateRoom: "なし",
    freeDrink: "あり",
    open: "月～日: 17:00～23:00 （料理L.O. 22:00 ドリンクL.O. 22:30）",
    close: "なし",
    pageUrl: `https://example.com/mock-shops/${seed.id}`,
    ...seed,
  };
  return { shop, areaCode, genreCode };
}

export const mockShops: MockShop[] = [
  mockShop(
    {
      id: "MOCK000001",
      name: "炭火焼 たけ",
      areaCode: "MA01",
      genreCode: "MG01",
      lunch: "あり",
      open: "月～金: 11:30～14:00 （料理L.O. 13:30）17:00～23:00 （料理L.O. 22:00）",
      capacity: 54,
    },
    "MB04",
  ),
  mockShop(
    {
      id: "MOCK000002",
      name: "ダイニング 風",
      areaCode: "MA01",
      genreCode: "MG02",
      nonSmoking: "一部禁煙",
      privateRoom: "あり ：2名～8名の半個室あり",
      capacity: 30,
    },
    "MB05",
  ),
  mockShop(
    {
      id: "MOCK000003",
      name: "和食 さくら",
      areaCode: "MA02",
      genreCode: "MG03",
      nonSmoking: null,
      lunch: "あり",
      course: "なし",
      open: "要問合せ",
      budget: null,
      capacity: null,
    },
    null,
  ),
  mockShop(
    {
      id: "MOCK000004",
      name: "イタリアン 灯",
      areaCode: "MA03",
      genreCode: "MG04",
      nonSmoking: "禁煙席なし",
      lunch: "あり",
      course: null,
      open: "月～日、祝日: 11:00～15:0017:00～22:00",
      capacity: 24,
    },
    "MB03",
  ),
  mockShop(
    {
      id: "MOCK000005",
      name: "焼肉 ひので",
      areaCode: "MA01",
      genreCode: "MG05",
      freeDrink: "あり ：2時間制",
      open: "月～土: 17:00～翌2:00 （料理L.O. 翌1:00）日、祝日: 16:00～23:00",
      capacity: 80,
    },
    "MB06",
  ),
  mockShop(
    {
      id: "MOCK000006",
      name: "カフェ食堂 ひだまり",
      areaCode: "MA02",
      genreCode: "MG03",
      lunch: "あり",
      course: "なし",
      freeDrink: "なし",
      open: "月～金: 11:00～15:00 （料理L.O. 14:30）",
      capacity: 18,
    },
    "MB02",
  ),
  mockShop(
    {
      id: "MOCK000007",
      name: "大衆酒場 まるいち",
      areaCode: "MA04",
      genreCode: "MG01",
      nonSmoking: "禁煙席なし",
      open: "月～日: 15:00～23:30",
      capacity: 60,
    },
    "MB03",
  ),
  mockShop(
    {
      id: "MOCK000008",
      name: "中華 青竹",
      areaCode: "MA05",
      genreCode: "MG06",
      lunch: "あり",
      privateRoom: "あり ：最大20名",
      open: "月～日: 11:30～14:30 17:30～22:00",
      capacity: 70,
    },
    "MB05",
  ),
  mockShop(
    {
      id: "MOCK000009",
      name: "バル エスパーダ",
      areaCode: "MA03",
      genreCode: "MG02",
      nonSmoking: "一部禁煙",
      open: "火～日: 18:00～翌1:00",
      capacity: 28,
    },
    "MB04",
  ),
  mockShop(
    {
      id: "MOCK000010",
      name: "割烹 しずく",
      areaCode: "MA05",
      genreCode: "MG03",
      course: "あり",
      freeDrink: "なし",
      privateRoom: "あり ：完全個室3室",
      capacity: 32,
    },
    "MB06",
  ),
  mockShop(
    {
      id: "MOCK000011",
      name: "居酒屋 ふくろう",
      areaCode: "MA02",
      genreCode: "MG01",
      photoUrl: "https://example.com/mock-images/MOCK000011.jpg",
      capacity: 120,
    },
    "MB04",
  ),
  mockShop(
    {
      id: "MOCK000012",
      name: "トラットリア 月",
      areaCode: "MA01",
      genreCode: "MG04",
      lunch: "あり",
      open: "月～金: 11:30～14:30 18:00～22:30 土、日: 11:30～22:30",
      capacity: 40,
    },
    "MB05",
  ),
  mockShop(
    {
      id: "MOCK000013",
      name: "ホルモン 一番",
      areaCode: "MA06",
      genreCode: "MG05",
      nonSmoking: "禁煙席なし",
      open: "月～日: 17:00～24:00",
      capacity: 45,
    },
    "MB03",
  ),
  mockShop(
    {
      id: "MOCK000014",
      name: "海鮮酒場 しおかぜ",
      areaCode: "MA06",
      genreCode: "MG01",
      lunch: "あり",
      open: "月～日: 11:00～23:00 （料理L.O. 22:00）",
      capacity: 66,
    },
    "MB04",
  ),
  mockShop(
    {
      id: "MOCK000015",
      name: "餃子 はなび",
      areaCode: "MA04",
      genreCode: "MG06",
      course: "なし",
      open: "月～日: 11:00～22:00",
      capacity: 22,
    },
    "MB02",
  ),
  mockShop(
    {
      id: "MOCK000016",
      name: "ワインバー 葡萄",
      areaCode: "MA03",
      genreCode: "MG02",
      open: "月～土: 19:00～翌3:00",
      capacity: 16,
      freeDrink: "なし",
    },
    "MB06",
  ),
  mockShop(
    {
      id: "MOCK000017",
      name: "そば処 いずみ",
      areaCode: "MA07",
      genreCode: "MG03",
      lunch: "あり",
      course: "なし",
      freeDrink: "なし",
      open: "月～土: 11:00～15:00",
      capacity: 20,
    },
    "MB02",
  ),
  mockShop(
    {
      id: "MOCK000018",
      name: "個室居酒屋 こもれび",
      areaCode: "MA01",
      genreCode: "MG01",
      privateRoom: "あり ：全席個室",
      capacity: 90,
    },
    "MB04",
  ),
  mockShop(
    {
      id: "MOCK000019",
      name: "ビストロ 小径",
      areaCode: "MA05",
      genreCode: "MG04",
      lunch: "あり",
      nonSmoking: "全面禁煙",
      capacity: 26,
    },
    "MB05",
  ),
  mockShop(
    {
      id: "MOCK000020",
      name: "焼鳥 とりまる",
      areaCode: "MA02",
      genreCode: "MG01",
      nonSmoking: "一部禁煙",
      open: "月～土: 17:00～23:00 日: 定休日",
      capacity: 35,
    },
    "MB03",
  ),
];
