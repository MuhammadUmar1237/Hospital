import ModuleManager from "../components/ModuleManager";
import ClinicalWorkflowManager from "../components/ClinicalWorkflowManager";

export const instant = false;

export default async function ModulePage({ params, searchParams }: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const [{ section }, query] = await Promise.all([params, searchParams]);
  if (section === "medical-records" || section === "laboratory" || section === "billing") {
    return <ClinicalWorkflowManager section={section} />;
  }
  return <ModuleManager section={section} createOnLoad={query.new === "1"} />;
}
