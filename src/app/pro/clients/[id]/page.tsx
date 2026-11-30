import { redirect } from "next/navigation";
import { getPro, requireUser } from "@/lib/auth";
import { proCanSeeClient } from "@/lib/access";
import { healthRecord } from "@/lib/record";
import { Page, PageTitle } from "@/components/ui";
import { HealthRecordView } from "@/components/HealthRecordView";

export default async function ClientRecord({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser("pro", `/pro/clients/${id}`);
  const pro = await getPro(user.id);
  const clientId = Number(id) || 0;
  if (!pro || !(await proCanSeeClient(pro.id, clientId))) redirect("/pro/clients");
  const rec = await healthRecord(clientId);
  return (
    <Page>
      <PageTitle eyebrow="Health record" title={rec.user.name || "Client"} sub={`${rec.user.goal || "No goal set"} · ${rec.user.dietType || "diet not set"} · targets ${rec.user.targetCalories} kcal, ${rec.user.targetProtein} g protein`} />
      <HealthRecordView rec={rec} />
    </Page>
  );
}
