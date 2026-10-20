import Nav from "@/components/Nav";
import { loadQuizSettings } from "@/lib/data";
import SettingsForm from "./SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await loadQuizSettings();
  return (
    <main>
      <Nav />
      <h1>設定</h1>
      <SettingsForm initial={settings} />
    </main>
  );
}
