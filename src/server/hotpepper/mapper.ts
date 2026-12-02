import type { Shop } from "@/lib/shop";
import type { RawShop } from "./schema";

export function toShop(raw: RawShop): Shop {
  const budget = raw.budget;
  return {
    id: raw.id,
    name: raw.name,
    // スマホ表示が主のため、スマホ向けの大きい画像を優先する
    photoUrl: raw.photo?.mobile?.l ?? raw.photo?.pc?.l ?? null,
    genreName: raw.genre?.name ?? null,
    budget:
      budget && (budget.code || budget.name || budget.average)
        ? { code: budget.code, name: budget.name, average: budget.average }
        : null,
    stationName: raw.station_name,
    address: raw.address,
    access: raw.access,
    capacity: raw.capacity,
    nonSmoking: raw.non_smoking,
    lunch: raw.lunch,
    course: raw.course,
    privateRoom: raw.private_room,
    freeDrink: raw.free_drink,
    open: raw.open,
    close: raw.close,
    pageUrl: raw.urls?.pc ?? null,
  };
}
