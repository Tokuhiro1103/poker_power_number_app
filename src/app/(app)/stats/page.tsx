import HandCell, { HandGrid } from "@/components/HandCell";
import LineChart from "@/components/LineChart";
import { Card, PageTitle, Stat } from "@/components/ui";
import { loadStats } from "@/lib/data";
import { GRID } from "@/lib/hands";

export const dynamic = "force-dynamic";

/** red (0%) to green (100%) */
const accColor = (rate: number) => `hsl(${Math.round(rate * 120)} 60% 52%)`;

export default async function StatsPage() {
  const s = await loadStats();
  const acc = new Map(s.hands.map((h) => [h.hand, h]));
  const maxSec = Math.max(5, Math.ceil(Math.max(0, ...s.days.map((d) => d.avgMs / 1000))));

  return (
    <>
      <PageTitle>成績</PageTitle>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat value={s.correctStreak} label="連続正解" />
        <Stat value={s.studyDayStreak} label="連続学習（日）" />
        <Stat value={s.totalAnswered} label="総回答数" />
        <Stat value={s.dueCount} label="復習期限のハンド" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,640px)_1fr]">
        <Card title="ハンド別 正答率（Lv1・Lv3）">
          <HandGrid>
            {GRID.flat().map((h) => {
              const a = acc.get(h);
              return (
                <HandCell
                  key={h}
                  hand={h}
                  value={a ? Math.round((a.correct / a.total) * 100) : undefined}
                  color={a ? accColor(a.correct / a.total) : "#3a4556"}
                />
              );
            })}
          </HandGrid>
          <p className="mt-2 text-xs text-muted">数字は正答率（%）。暗い色は未出題。</p>
        </Card>

        <div className="flex flex-col gap-4">
          {s.days.length === 0 ? (
            <Card>
              <p className="text-sm text-muted">まだ回答履歴がありません。</p>
            </Card>
          ) : (
            <>
              <Card title="正答率の推移（直近60日）">
                <LineChart
                  title="正答率"
                  unit="%"
                  max={100}
                  points={s.days.map((d) => ({ label: d.day, value: (d.correct / d.total) * 100 }))}
                />
              </Card>
              <Card title="平均回答時間の推移">
                <LineChart
                  title="平均回答時間"
                  unit="s"
                  max={maxSec}
                  points={s.days.map((d) => ({ label: d.day, value: d.avgMs / 1000 }))}
                />
              </Card>
            </>
          )}
        </div>
      </div>
    </>
  );
}
