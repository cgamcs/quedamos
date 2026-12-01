import type { Metadata } from "next";
import { ProfileForm, requireUser, SignOutButton } from "@/features/auth";
import { TIMEZONES } from "@/shared/lib/dates";
import { Card } from "@/shared/ui/card";
import { PageHeader } from "@/shared/ui/page-header";

export const metadata: Metadata = { title: "Ajustes" };

export default async function SettingsPage() {
  const me = await requireUser();
  return (
    <>
      <PageHeader eyebrow={me.email} title="Ajustes" />
      <Card className="flex max-w-xl flex-col gap-4">
        <ProfileForm name={me.name} timezone={me.timezone} timezones={TIMEZONES} />
      </Card>
      <div>
        <SignOutButton />
      </div>
    </>
  );
}
