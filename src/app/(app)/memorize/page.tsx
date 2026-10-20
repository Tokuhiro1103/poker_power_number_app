import { PageTitle } from "@/components/ui";
import { loadTableState } from "@/lib/data";
import Memorize from "./Memorize";

export const dynamic = "force-dynamic";

export default async function MemorizePage() {
  const state = await loadTableState();
  return (
    <>
      <PageTitle>暗記モード</PageTitle>
      <Memorize values={state.values} notes={state.notes} bands={state.bandConfig} />
    </>
  );
}
