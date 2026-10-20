import { PageTitle } from "@/components/ui";
import { loadQuizSettings, loadTableState, loadWrongSituations } from "@/lib/data";
import { rebuildQuestion, shuffle, type Question } from "@/lib/quiz";
import Quiz from "../quiz/Quiz";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const [{ values }, settings, wrong] = await Promise.all([
    loadTableState(),
    loadQuizSettings(),
    loadWrongSituations(),
  ]);
  const questions = shuffle(
    wrong.map((w) => rebuildQuestion(w, values)).filter((x): x is Question => x !== null),
  );
  return (
    <>
      <PageTitle sub={`最近間違えて、まだ正解し直していない問題です（${questions.length}問）`}>復習</PageTitle>
      <Quiz values={values} settings={settings} due={[]} review={questions} />
    </>
  );
}
