import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Shop } from "@/lib/shop";
import { toShopCardView } from "../domain/toShopCardView";
import { ShopCard } from "./ShopCard";

const shop: Shop = {
  id: "TEST000001",
  name: "架空酒場 テスト",
  photoUrl: "https://example.com/photo.jpg",
  genreName: "居酒屋",
  budget: { code: "B003", name: "3001～4000円", average: null },
  stationName: "架空",
  address: "東京都架空区1-1",
  access: "架空駅から徒歩1分",
  capacity: 40,
  nonSmoking: "全面禁煙",
  lunch: "あり",
  course: "あり",
  privateRoom: null,
  freeDrink: null,
  open: "11:30～14:00 17:00～23:00",
  close: "日曜日",
  pageUrl: "https://example.com/shop",
};

const renderCard = (override: Partial<Shop> = {}, children?: React.ReactNode) =>
  render(
    <ShopCard shop={toShopCardView({ ...shop, ...override })}>
      {children}
    </ShopCard>,
  );

describe("ShopCard", () => {
  it("概要に店名・ジャンル・最寄駅・予算・判断材料を表示する", () => {
    renderCard();
    const card = screen.getByRole("article", { name: "架空酒場 テスト" });
    expect(
      within(card).getByRole("heading", { name: "架空酒場 テスト" }),
    ).toBeInTheDocument();
    expect(card).toHaveTextContent("居酒屋｜架空駅");
    expect(card).toHaveTextContent("予算: 3,001〜4,000円");
    expect(card).toHaveTextContent("禁煙: 全面禁煙");
    expect(card).toHaveTextContent("昼: ○");
    expect(card).toHaveTextContent("夜: ○（目安）");
    expect(card).toHaveTextContent("コースあり（コースのみかは未確認）");
    expect(card).not.toHaveTextContent("コース: コースあり");
  });

  it("コースの値がない場合は「コース: 未確認」と表示する", () => {
    renderCard({ course: null });
    expect(screen.getByRole("article")).toHaveTextContent("コース: 未確認");
  });

  it("値がない判断材料は「未確認」と表示し、補足項目は表示しない", () => {
    renderCard({
      nonSmoking: null,
      budget: null,
      genreName: null,
      stationName: null,
    });
    const card = screen.getByRole("article");
    expect(card).toHaveTextContent("禁煙: 未確認");
    expect(card).toHaveTextContent("予算: 未確認");
    expect(card).not.toHaveTextContent("｜");
  });

  it("写真は遅延読み込みの<img>で表示する", () => {
    renderCard();
    const image = screen.getByRole("img", { name: "架空酒場 テストの写真" });
    expect(image).toHaveAttribute("src", "https://example.com/photo.jpg");
    expect(image).toHaveAttribute("loading", "lazy");
  });

  it("AC2-5 写真がない店舗では「写真なし」を表示する", () => {
    renderCard({ photoUrl: null });
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("写真なし")).toBeInTheDocument();
  });

  it("AC2-6 「詳細」で営業時間・定休日・アクセス・掲載元リンクが開閉する", async () => {
    renderCard();
    const details = screen.getByText("詳細").closest("details");
    expect(details).not.toHaveAttribute("open");

    await userEvent.click(screen.getByText("詳細"));
    expect(details).toHaveAttribute("open");
    expect(details).toHaveTextContent("営業時間: 11:30～14:00 17:00～23:00");
    expect(details).toHaveTextContent("定休日: 日曜日");
    expect(details).toHaveTextContent("アクセス: 架空駅から徒歩1分");
    expect(details).toHaveTextContent(
      "※夜の○✕は営業時間から当サービスが判定した目安です",
    );

    await userEvent.click(screen.getByText("詳細"));
    expect(details).not.toHaveAttribute("open");
  });

  it("AC2-7 掲載元とGoogleマップのリンクは別タブで開き、参照元を送らない", () => {
    renderCard();
    for (const name of ["ホットペッパーで見る", "Googleマップで口コミを見る"]) {
      const link = screen.getByRole("link", { name, hidden: true });
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noreferrer noopener");
    }
    expect(
      screen.getByRole("link", { name: "ホットペッパーで見る", hidden: true }),
    ).toHaveAttribute("href", "https://example.com/shop");
  });

  it("掲載元URLがない場合は掲載元リンクを表示しない", () => {
    renderCard({ pageUrl: null });
    expect(
      screen.queryByRole("link", {
        name: "ホットペッパーで見る",
        hidden: true,
      }),
    ).not.toBeInTheDocument();
  });

  it("操作部分を外から差し込める", () => {
    renderCard({}, <button type="button">候補に追加</button>);
    const card = screen.getByRole("article");
    expect(
      within(card).getByRole("button", { name: "候補に追加" }),
    ).toBeInTheDocument();
  });
});
