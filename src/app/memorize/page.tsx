import Nav from "@/components/Nav";
import { loadTableState } from "@/lib/data";
import Memorize from "./Memorize";

export const dynamic = "force-dynamic";

export default async function MemorizePage() {
  const state = await loadTableState();
  return (
    <main>
      <Nav />
      <h1>暗記モード</h1>
      <Memorize values={state.values} notes={state.notes} bands={state.bandConfig} />
    </main>
  );
}
