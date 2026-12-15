import { requireCustomer } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  return <AppShell customer={await requireCustomer()}>{children}</AppShell>;
}
