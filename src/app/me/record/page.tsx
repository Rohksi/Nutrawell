import { requireUser } from "@/lib/auth";
import { healthRecord } from "@/lib/record";
import { todayIST } from "@/lib/util";
import { Card, Page, PageTitle } from "@/components/ui";
import { HealthRecordView } from "@/components/HealthRecordView";
import { addLabResult, updateProfile } from "@/app/actions/client";

export const metadata = { title: "Health record" };

export default async function Record() {
  const user = await requireUser("client", "/me/record");
  const rec = await healthRecord(user.id);
  return (
    <Page>
      <PageTitle eyebrow="Lifelong health record" title="Everything in one place" sub="Every expert you book sees this record, so no consult starts from zero." />
      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <Card title="Profile & daily targets">
          <form action={updateProfile} className="grid grid-cols-2 gap-3">
            <div className="col-span-2"><label className="label" htmlFor="p-name">Name</label><input id="p-name" name="name" defaultValue={user.name} className="input" /></div>
            <div className="col-span-2"><label className="label" htmlFor="p-goal">Goal</label><input id="p-goal" name="goal" defaultValue={user.goal} className="input" /></div>
            <div className="col-span-2"><label className="label" htmlFor="p-diet">Diet</label><input id="p-diet" name="dietType" defaultValue={user.dietType} className="input" /></div>
            <div><label className="label" htmlFor="p-kcal">Calories / day</label><input id="p-kcal" name="targetCalories" type="number" defaultValue={user.targetCalories} className="input" /></div>
            <div><label className="label" htmlFor="p-prot">Protein g / day</label><input id="p-prot" name="targetProtein" type="number" defaultValue={user.targetProtein} className="input" /></div>
            <button className="btn-primary col-span-2">Save</button>
          </form>
        </Card>
        <Card title="Add a lab result">
          <form action={addLabResult} className="grid grid-cols-2 gap-3">
            <div className="col-span-2"><label className="label" htmlFor="l-test">Test</label><input id="l-test" name="test" required className="input" placeholder="Vitamin B12" list="tests" />
              <datalist id="tests">{["Vitamin D (25-OH)", "Vitamin B12", "HbA1c", "Fasting glucose", "Haemoglobin", "TSH", "Ferritin", "LDL cholesterol"].map((x) => <option key={x} value={x} />)}</datalist>
            </div>
            <div><label className="label" htmlFor="l-val">Result</label><input id="l-val" name="value" required className="input" /></div>
            <div><label className="label" htmlFor="l-unit">Unit</label><input id="l-unit" name="unit" className="input" placeholder="pg/mL" /></div>
            <div><label className="label" htmlFor="l-day">Date</label><input id="l-day" name="day" type="date" defaultValue={todayIST()} className="input" /></div>
            <div><label className="label" htmlFor="l-note">Note</label><input id="l-note" name="note" className="input" placeholder="Low" /></div>
            <button className="btn-primary col-span-2">Add result</button>
          </form>
        </Card>
      </div>
      <HealthRecordView rec={rec} rxHref={(id) => `/me/rx/${id}`} />
    </Page>
  );
}
