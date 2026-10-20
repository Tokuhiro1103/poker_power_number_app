import Nav from "@/components/Nav";
import { loadTableState } from "@/lib/data";
import Editor from "./Editor";

export const dynamic = "force-dynamic";

export default async function EditPage() {
  const { values, bandConfig } = await loadTableState();
  return (
    <main>
      <Nav />
      <h1>表の編集</h1>
      <Editor initialValues={values} initialBands={bandConfig} />
    </main>
  );
}
