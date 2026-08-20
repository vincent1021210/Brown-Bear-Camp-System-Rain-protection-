"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getBoardProgress, type BoardProgress } from "@/lib/client-db";

const GM_UNLOCK_KEY = "gmUnlocked";

/** 依關卡著色（對應附件 C1–C8） */
const STATION_COLORS = [
  "#3B82F6",
  "#22C55E",
  "#EAB308",
  "#F97316",
  "#FB7185",
  "#EF4444",
  "#DC2626",
  "#B91C1C",
];

function formatUpdatedAt(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString("zh-TW", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return "—";
  }
}

export function TeamProgressBoard() {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const [data, setData] = useState<BoardProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(true);

  useEffect(() => {
    if (sessionStorage.getItem(GM_UNLOCK_KEY) !== "1") {
      router.replace("/gm");
      return;
    }
    sessionStorage.setItem("role", "gm");
    setAllowed(true);
  }, [router]);

  useEffect(() => {
    if (!allowed) return;

    let cancelled = false;

    async function load() {
      try {
        const board = await getBoardProgress();
        if (cancelled) return;
        setData(board);
        setError(null);
        setLive(true);
      } catch {
        if (!cancelled) {
          setError("載入看板失敗");
          setLive(false);
        }
      }
    }

    void load();
    const timer = setInterval(() => void load(), 2500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [allowed]);

  if (!allowed) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#14161c] text-[#9aa3b2]">
        請先進入關主…
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[#14161c] text-[#f0c674]">
        <p>{error}</p>
        <Link href="/gm" className="text-sm text-[#9aa3b2] underline">
          返回關主畫面
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#14161c] text-[#9aa3b2]">
        載入每小隊統計圖…
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#14161c] px-4 py-5 text-white sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Link href="/gm" className="text-sm text-[#9aa3b2] hover:text-white">
            ← 返回關主畫面
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={[
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium",
                live
                  ? "bg-[#1f3d2a] text-[#6ee7a0]"
                  : "bg-[#3a2a1a] text-[#f0c674]",
              ].join(" ")}
            >
              <span className="text-sm leading-none">⚡</span>
              {live ? "實時更新中…" : "連線異常"}
            </span>
            <span className="text-xs text-[#9aa3b2]">
              最後更新：{formatUpdatedAt(data.updatedAt)}
            </span>
          </div>
        </div>

        <header className="mb-5">
          <h1 className="text-xl font-semibold tracking-wide text-white sm:text-2xl">
            活動闖關進度實時看板（{data.teamCount} 小隊 x {data.stationCount}{" "}
            關卡）
          </h1>
          <p className="mt-1 text-sm text-[#9aa3b2]">{data.event.name}</p>
        </header>

        <div className="overflow-x-auto rounded-2xl border border-[#2a2f3a] bg-[#1a1d24] p-4 shadow-[0_8px_32px_rgba(0,0,0,0.35)]">
          <div
            className="grid min-w-[720px] gap-2"
            style={{
              gridTemplateColumns: `7.5rem repeat(${data.stations.length}, minmax(3.25rem, 1fr)) 3.5rem 4.5rem`,
            }}
          >
            <div className="px-1 py-2 text-xs font-medium text-[#9aa3b2]">
              小隊
            </div>
            {data.stations.map((station) => (
              <div
                key={station.id}
                className="px-1 py-2 text-center text-xs font-medium text-[#9aa3b2]"
                title={station.name}
              >
                關卡 {station.order}
              </div>
            ))}
            <div className="px-1 py-2 text-center text-xs font-medium text-[#9aa3b2]">
              排行
            </div>
            <div className="px-1 py-2 text-center text-xs font-medium text-[#9aa3b2]">
              總通關率
            </div>

            {data.rows.map((row) => (
              <div key={row.team.id} className="contents">
                <div className="flex items-center rounded-xl bg-[#22262f] px-3 py-2.5 text-sm font-medium text-[#e8edf5]">
                  <span className="mr-1.5 text-[#f0c674]">{row.team.emblem}</span>
                  {row.team.name}
                </div>
                {row.cells.map((cell) => {
                  const done = cell.state === "pass";
                  const color =
                    STATION_COLORS[(cell.order - 1) % STATION_COLORS.length] ??
                    STATION_COLORS[0];
                  return (
                    <div
                      key={`${row.team.id}-${cell.stationId}`}
                      className="flex items-center justify-center"
                    >
                      <div
                        className={[
                          "flex h-10 w-full max-w-[3.5rem] items-center justify-center rounded-lg text-xs font-bold transition-all duration-500",
                          done
                            ? "text-white shadow-[0_0_12px_rgba(255,255,255,0.12)]"
                            : "bg-[#3a3f4a] text-transparent",
                        ].join(" ")}
                        style={done ? { backgroundColor: color } : undefined}
                        title={
                          done
                            ? `${cell.shortName}・通過`
                            : cell.state === "fail"
                              ? `${cell.shortName}・不通過`
                              : `${cell.shortName}・未完成`
                        }
                      >
                        {done ? `C${cell.order}` : "·"}
                      </div>
                    </div>
                  );
                })}
                <div className="flex items-center justify-center rounded-xl bg-[#22262f] text-sm font-semibold text-white">
                  {row.rank}
                </div>
                <div className="flex items-center justify-center rounded-xl bg-[#22262f] text-sm font-semibold text-[#6ee7a0]">
                  {row.rate}%
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#2a2f3a] bg-[#1a1d24] px-4 py-3 text-xs text-[#c5ccd8]">
            <span className="inline-flex items-center gap-2">
              <span
                className="inline-block h-3.5 w-3.5 rounded"
                style={{ backgroundColor: STATION_COLORS[0] }}
              />
              已完成關卡（依關卡著色）
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-3.5 w-3.5 rounded bg-[#3a3f4a]" />
              未完成關卡（灰色）
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#2a2f3a] bg-[#1a1d24] px-4 py-3 text-xs text-[#c5ccd8]">
            {data.stations.map((station, index) => (
              <span
                key={station.id}
                className="inline-flex items-center gap-1.5"
              >
                <span
                  className="inline-block h-3 w-3 rounded"
                  style={{
                    backgroundColor:
                      STATION_COLORS[index % STATION_COLORS.length],
                  }}
                />
                C{station.order}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
