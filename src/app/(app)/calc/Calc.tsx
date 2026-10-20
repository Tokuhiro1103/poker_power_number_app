"use client";

import { useState } from "react";
import HandCell, { HandGrid } from "@/components/HandCell";
import { Card, Chip, inputCls } from "@/components/ui";
import { GRID } from "@/lib/hands";
import { colorFor, type BandConfig } from "@/lib/model";
import { mValue } from "@/lib/table";

export default function Calc({ values, bands }: { values: Record<string, number>; bands: BandConfig }) {
  const [stack, setStack] = useState(15);
  const [ante, setAnte] = useState(false);
  const [behind, setBehind] = useState(3);

  const m = mValue(stack, ante);
  const threshold = m * behind;
  const count = Object.values(values).filter((v) => v >= threshold).length;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,640px)_1fr]">
      <HandGrid>
        {GRID.flat().map((h) => {
          const v = values[h];
          const on = v !== undefined && v >= threshold;
          return <HandCell key={h} hand={h} value={v} color={colorFor(v, bands)} lit={on} dim={!on} />;
        })}
      </HandGrid>

      <div className="flex flex-col gap-4">
        <Card title="状況">
          <div className="flex flex-col gap-4">
            <label className="flex items-center gap-2 text-sm text-muted">
              スタック
              <input
                type="number"
                min={1}
                inputMode="numeric"
                className={`${inputCls} w-24`}
                value={stack}
                onChange={(e) => setStack(Math.max(0, Number(e.target.value)))}
              />
              bb
            </label>
            <div className="flex gap-1.5">
              <Chip on={!ante} onClick={() => setAnte(false)}>
                アンティなし
              </Chip>
              <Chip on={ante} onClick={() => setAnte(true)}>
                アンティあり
              </Chip>
            </div>
            <div>
              <div className="mb-1.5 text-sm text-muted">後ろの人数</div>
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <Chip key={n} on={behind === n} onClick={() => setBehind(n)}>
                    {n}人
                  </Chip>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <Card title="結果">
          <div className="text-sm">
            {stack} ÷ {ante ? 2.5 : 1.5} = {+(stack / (ante ? 2.5 : 1.5)).toFixed(2)} → <strong>M = {m}</strong>
          </div>
          <div className="mt-1 text-sm">
            M × {behind} = <strong className="text-accent">{threshold}</strong>
          </div>
          <p className="mt-2 text-sm text-muted">
            パワーナンバー {threshold} 以上でオールイン（{count}ハンド）
          </p>
        </Card>
      </div>
    </div>
  );
}
