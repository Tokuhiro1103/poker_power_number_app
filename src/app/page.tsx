import Link from "next/link";
import Nav from "@/components/Nav";
import { loadStats, loadTableState } from "@/lib/data";
import { ALL_HANDS } from "@/lib/hands";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [{ values }, stats] = await Promise.all([loadTableState(), loadStats()]);
  const filled = Object.keys(values).length;
  return (
    <main>
      <Nav />
      <h1>パワーナンバー暗記</h1>
      <p className="muted">
        入力済み: {filled} / {ALL_HANDS.length} ハンド · 連続学習 {stats.studyDayStreak}日 · 連続正解{" "}
        {stats.correctStreak} · 復習期限 {stats.dueCount}ハンド
      </p>
      <div className="menu">
        <Link href="/edit">表の編集</Link>
        <Link href="/memorize">暗記モード</Link>
        <Link href="/quiz">クイズ</Link>
        <Link href="/review">復習（間違えた問題）</Link>
        <Link href="/stats">成績</Link>
        <Link href="/calc">早見モード</Link>
        <Link href="/settings">設定</Link>
      </div>
    </main>
  );
}
