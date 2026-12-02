// アプリ内で扱う店舗・検索条件の型（ホットペッパーの項目名に依存しない。architecture.md 4.1）
// 値が取れない項目は null。表示上の「未確認」などの扱いは features/shop の表示ルールで決める（SP2）。

export type ShopBudget = {
  code: string | null;
  name: string | null;
  average: string | null;
};

export type Shop = {
  id: string;
  name: string;
  photoUrl: string | null;
  genreName: string | null;
  budget: ShopBudget | null;
  stationName: string | null;
  address: string | null;
  access: string | null;
  capacity: number | null;
  nonSmoking: string | null;
  lunch: string | null;
  course: string | null;
  privateRoom: string | null;
  freeDrink: string | null;
  open: string | null;
  close: string | null;
  pageUrl: string | null;
};

export type MasterItem = {
  code: string;
  name: string;
};

export type ShopMasters = {
  areas: MasterItem[];
  genres: MasterItem[];
  budgets: MasterItem[];
};

export type ShopSearchConditions = {
  areaCodes: string[];
  keyword?: string;
  genreCode?: string;
  budgetCode?: string;
  nonSmoking?: boolean;
  lunch?: boolean;
  course?: boolean;
  privateRoom?: boolean;
  freeDrink?: boolean;
};

export type ShopSearchResult = {
  total: number;
  shops: Shop[];
};
