import Nav from "@/components/Nav";
import { loadTableState } from "@/lib/data";
import Calc from "./Calc";

export const dynamic = "force-dynamic";

export default async function CalcPage() {
  const state = await loadTableState();
  return (
    <main>
      <Nav />
      <h1>早見モード</h1>
      <Calc values={state.values} bands={state.bandConfig} />
    </main>
  );
}
