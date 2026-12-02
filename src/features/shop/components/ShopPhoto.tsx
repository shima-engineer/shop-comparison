type Props = {
  name: string;
  photoUrl: string | null;
};

export function ShopPhoto({ name, photoUrl }: Props) {
  if (!photoUrl) {
    return (
      <div className="flex size-21 shrink-0 items-center justify-center rounded bg-muted text-xs text-muted-foreground">
        写真なし
      </div>
    );
  }
  return (
    // next/image は画像をVercel側で変換・キャッシュするため使わない（architecture.md D10）
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photoUrl}
      alt={`${name}の写真`}
      width={84}
      height={84}
      loading="lazy"
      className="size-21 shrink-0 rounded object-cover"
    />
  );
}
