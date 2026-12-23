"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ErrorMessage } from "@/components/feedback/ErrorMessage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { buildAdminUrlMemo } from "@/features/share/domain/invitationText";
import { lineShareUrl } from "@/features/share/domain/lineShareUrl";
import { useCopy } from "@/features/share/hooks/useCopy";
import { getAdminUrl } from "../actions";
import { clearCreatedPollMarker } from "../hooks/useCreatedPollMarker";

const NETWORK_ERROR_MESSAGE =
  "通信できませんでした。電波の良い場所で再試行してください";

type Props = {
  pollId: string;
  title: string;
};

type AdminUrlState =
  | { status: "loading" }
  | { status: "loaded"; adminUrl: string }
  | { status: "error"; message: string };

// SC-03 ②幹事用URLの保存と「管理ページへ進む」。管理URLはこの端末のHttpOnly Cookieからサーバーが取得する（SP4）
export function AdminUrlSection({ pollId, title }: Props) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<AdminUrlState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const { message, copy } = useCopy();

  useEffect(() => {
    let isCurrent = true;
    async function load() {
      try {
        const response = await getAdminUrl(pollId);
        if (!isCurrent) return;
        setState(
          response.ok
            ? { status: "loaded", adminUrl: response.data.adminUrl }
            : { status: "error", message: response.error.message },
        );
      } catch {
        if (isCurrent)
          setState({ status: "error", message: NETWORK_ERROR_MESSAGE });
      }
    }
    // useEffect の関数自体は async にできないため、例外を内側で処理する load を呼ぶ
    void load();
    return () => {
      isCurrent = false;
    };
  }, [pollId, attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((count) => count + 1);
  }

  return (
    <>
      <section
        aria-labelledby="admin-url-heading"
        className="space-y-3 rounded-md border-2 border-destructive p-4"
      >
        <h2 id="admin-url-heading" className="font-bold">
          ② 幹事用URLを保存してください
        </h2>
        <p className="text-sm">
          このURLを知っている人は締切・決定ができます。グループには送らないでください。
        </p>
        {state.status === "loading" ? (
          <Skeleton
            role="status"
            className="h-9 w-full"
            aria-label="幹事用URLを読み込み中"
          />
        ) : null}
        {state.status === "error" ? (
          <ErrorMessage message={state.message} onRetry={retry} />
        ) : null}
        {state.status === "loaded" ? (
          <>
            <label htmlFor={inputId} className="sr-only">
              幹事用URL
            </label>
            <Input
              id={inputId}
              ref={inputRef}
              value={state.adminUrl}
              readOnly
            />
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  if (inputRef.current) void copy(inputRef.current);
                }}
              >
                コピー
              </Button>
              <Button asChild variant="outline" className="flex-1">
                <a
                  href={lineShareUrl(buildAdminUrlMemo(title, state.adminUrl))}
                >
                  LINEで自分に送る
                </a>
              </Button>
            </div>
            <p role="status" className="text-sm">
              {message}
            </p>
          </>
        ) : null}
        <p className="text-xs text-muted-foreground">
          なくすと復旧できません（このブラウザにも保存されます）
        </p>
      </section>

      {state.status === "loaded" ? (
        <Button asChild variant="secondary" className="w-full">
          <Link href={state.adminUrl} onClick={clearCreatedPollMarker}>
            管理ページへ進む
          </Link>
        </Button>
      ) : null}
    </>
  );
}
