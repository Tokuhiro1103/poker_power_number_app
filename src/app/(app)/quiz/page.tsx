import { PageTitle } from "@/components/ui";
import { loadDueHands, loadQuizSettings, loadTableState } from "@/lib/data";
import Quiz from "./Quiz";

export const dynamic = "force-dynamic";

export default async function QuizPage() {
  const [{ values }, settings, due] = await Promise.all([
    loadTableState(),
    loadQuizSettings(),
    loadDueHands(),
  ]);
  return (
    <>
      <PageTitle>クイズ</PageTitle>
      <Quiz values={values} settings={settings} due={due} />
    </>
  );
}
