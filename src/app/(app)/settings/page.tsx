import { PageTitle } from "@/components/ui";
import { loadQuizSettings } from "@/lib/data";
import SettingsForm from "./SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await loadQuizSettings();
  return (
    <>
      <PageTitle>設定</PageTitle>
      <SettingsForm initial={settings} />
    </>
  );
}
