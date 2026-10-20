import Nav from "@/components/Nav";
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
    <main>
      <Nav />
      <h1>クイズ</h1>
      <Quiz values={values} settings={settings} due={due} />
    </main>
  );
}
