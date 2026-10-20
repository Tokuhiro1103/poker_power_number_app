import { PageTitle } from "@/components/ui";
import { loadTableState } from "@/lib/data";
import Editor from "./Editor";

export const dynamic = "force-dynamic";

export default async function EditPage() {
  const { values, bandConfig } = await loadTableState();
  return (
    <>
      <PageTitle sub="マスをタップして数値を入力。Enterで次のマスへ進みます。">表の編集</PageTitle>
      <Editor initialValues={values} initialBands={bandConfig} />
    </>
  );
}
