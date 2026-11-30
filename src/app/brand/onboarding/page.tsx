import { redirect } from "next/navigation";
import { getBrand, requireUser } from "@/lib/auth";
import { Page, PageTitle } from "@/components/ui";
import { BrandForm } from "./BrandForm";

export const metadata = { title: "List your brand" };

export default async function BrandOnboarding() {
  const user = await requireUser(undefined, "/brand/onboarding");
  if (await getBrand(user.id)) redirect("/brand");
  return (
    <Page narrow>
      <PageTitle eyebrow="For supplement brands" title="List your brand on Nutrawell" sub="Only FSSAI-licensed brands are listed. We check your licence and every product claim before it goes live." />
      <BrandForm />
    </Page>
  );
}
