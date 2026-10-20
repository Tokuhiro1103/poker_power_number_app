import { PageTitle } from "@/components/ui";
import { loadTableState } from "@/lib/data";
import Calc from "./Calc";

export const dynamic = "force-dynamic";

export default async function CalcPage() {
  const state = await loadTableState();
  return (
    <>
      <PageTitle sub="復習用の判定電卓です。">早見モード</PageTitle>
      <Calc values={state.values} bands={state.bandConfig} />
    </>
  );
}
