"use client";

import { useState } from "react";
import HandCell from "@/components/HandCell";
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
    <>
      <div className="row">
        <label className="row">
          スタック
          <input
            type="number"
            min={1}
            inputMode="numeric"
            style={{ width: 90 }}
            value={stack}
            onChange={(e) => setStack(Math.max(0, Number(e.target.value)))}
          />
          bb
        </label>
        <label className="row">
          <input type="checkbox" checked={ante} onChange={(e) => setAnte(e.target.checked)} />
          アンティあり
        </label>
        <label className="row">
          後ろの人数
          <select value={behind} onChange={(e) => setBehind(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>
                {n}人
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="panel">
        <div>
          {stack} ÷ {ante ? 2.5 : 1.5} = {+(stack / (ante ? 2.5 : 1.5)).toFixed(2)} → <strong>M={m}</strong>
        </div>
        <div>
          M × {behind} = <strong>{threshold}</strong> → パワーナンバー {threshold} 以上でオールイン（{count}ハンド）
        </div>
      </div>

      <div className="grid">
        {GRID.flat().map((h) => {
          const v = values[h];
          const on = v !== undefined && v >= threshold;
          return (
            <HandCell
              key={h}
              hand={h}
              value={v}
              color={colorFor(v, bands)}
              className={on ? "lit" : "dim"}
            />
          );
        })}
      </div>
    </>
  );
}
