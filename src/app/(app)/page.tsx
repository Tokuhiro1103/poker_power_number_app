import Link from "next/link";
import { PageTitle, Stat } from "@/components/ui";
import { loadStats, loadTableState } from "@/lib/data";
import { ALL_HANDS } from "@/lib/hands";

export const dynamic = "force-dynamic";

const MENU = [
  { href: "/quiz", title: "クイズ", desc: "数値当て・M値・本番形式・逆引き・グリッド塗り" },
  { href: "/memorize", title: "暗記モード", desc: "暗記カード、しきい値スライダー、系統別、メモ" },
  { href: "/review", title: "復習", desc: "間違えた問題だけをもう一度" },
  { href: "/stats", title: "成績", desc: "正答率の推移、ハンド別ヒートマップ" },
  { href: "/calc", title: "早見モード", desc: "スタックと人数からオールインできるハンドを表示" },
  { href: "/edit", title: "表の編集", desc: "パワーナンバーの入力、数値帯と色の設定" },
  { href: "/settings", title: "設定", desc: "制限時間、スタック範囲、出題範囲" },
];

export default async function Home() {
  const [{ values }, stats] = await Promise.all([loadTableState(), loadStats()]);
  return (
    <>
      <PageTitle sub="オールインの判断を、表の暗記で素早く。">ホーム</PageTitle>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat value={`${Object.keys(values).length}/${ALL_HANDS.length}`} label="入力済みハンド" />
        <Stat value={stats.studyDayStreak} label="連続学習（日）" />
        <Stat value={stats.correctStreak} label="連続正解" />
        <Stat value={stats.dueCount} label="復習期限のハンド" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {MENU.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="rounded-2xl border border-line bg-surface p-4 transition hover:border-accent/60"
          >
            <div className="font-semibold">{m.title}</div>
            <div className="mt-1 text-sm text-muted">{m.desc}</div>
          </Link>
        ))}
      </div>
    </>
  );
}
