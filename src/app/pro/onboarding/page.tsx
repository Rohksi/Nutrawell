import { redirect } from "next/navigation";
import { getPro, requireUser } from "@/lib/auth";
import { Page, PageTitle } from "@/components/ui";
import { OnboardForm } from "./OnboardForm";

export const metadata = { title: "Join as an expert" };

export default async function Onboarding() {
  const user = await requireUser(undefined, "/pro/onboarding");
  if (await getPro(user.id)) redirect("/pro");
  return (
    <Page narrow>
      <PageTitle eyebrow="For nutritionists & doctors" title="Set up your Nutrawell practice" sub="We verify your licence before you can take paid consultations, usually within a day." />
      <OnboardForm defaultName={user.name} />
    </Page>
  );
}
