import Nav from "@/components/Nav";
import HandCell from "@/components/HandCell";
import LineChart from "@/components/LineChart";
import { loadStats } from "@/lib/data";
import { GRID } from "@/lib/hands";

export const dynamic = "force-dynamic";

/** red (0%) to green (100%) */
const accColor = (rate: number) => `hsl(${Math.round(rate * 120)} 65% 55%)`;

export default async function StatsPage() {
  const s = await loadStats();
  const acc = new Map(s.hands.map((h) => [h.hand, h]));
  const maxSec = Math.max(5, Math.ceil(Math.max(0, ...s.days.map((d) => d.avgMs / 1000))));

  return (
    <main>
      <Nav />
      <h1>成績</h1>

      <div className="row" style={{ gap: 24 }}>
        <div>
          <div className="big">{s.correctStreak}</div>
          <div className="muted">連続正解</div>
        </div>
        <div>
          <div className="big">{s.studyDayStreak}</div>
          <div className="muted">連続学習日数</div>
        </div>
        <div>
          <div className="big">{s.totalAnswered}</div>
          <div className="muted">総回答数</div>
        </div>
        <div>
          <div className="big">{s.dueCount}</div>
          <div className="muted">復習期限のハンド</div>
        </div>
      </div>

      {s.days.length === 0 ? (
        <p className="muted">まだ回答履歴がありません。</p>
      ) : (
        <>
          <h2>推移（直近60日）</h2>
          <LineChart
            title="正答率"
            unit="%"
            max={100}
            points={s.days.map((d) => ({ label: d.day, value: (d.correct / d.total) * 100 }))}
          />
          <LineChart
            title="平均回答時間"
            unit="s"
            max={maxSec}
            points={s.days.map((d) => ({ label: d.day, value: d.avgMs / 1000 }))}
          />
        </>
      )}

      <h2>ハンド別 正答率</h2>
      <p className="muted">Lv1・Lv3の回答のみ。数字は正答率（%）、灰色は未出題。</p>
      <div className="grid">
        {GRID.flat().map((h) => {
          const a = acc.get(h);
          return (
            <HandCell
              key={h}
              hand={h}
              value={a ? Math.round((a.correct / a.total) * 100) : undefined}
              color={a ? accColor(a.correct / a.total) : "#9aa0a6"}
            />
          );
        })}
      </div>
    </main>
  );
}
