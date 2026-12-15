import Link from "next/link";
import { PhoneOutgoing } from "lucide-react";
import { requireCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { dialerToken, listNumbers, WORKING } from "@/lib/numbers";
import { loadLines } from "@/lib/lines";
import { getHasos } from "@/lib/services";
import { formatPhone } from "@/lib/format";
import { DEMO } from "@/lib/demo";
import { buttonClass, Card, EmptyState, PageHeader } from "@/components/ui";
import { Dialer, type DialerLine } from "@/components/Dialer";

export const metadata = { title: "Discador" };

export default async function DialerPage() {
  const customer = await requireCustomer();
  const lines = (await loadLines(await listNumbers(getDb(), customer.id))).filter(
    (l) => WORKING.includes(l.number.status) && l.connection === "CONNECTED",
  );
  const dialerLines: DialerLine[] = [];
  for (const l of lines) {
    const token = await dialerToken(getHasos(), l.number).catch(() => null);
    if (token) dialerLines.push({ id: l.number.id, label: formatPhone(l.phone), token });
  }

  return (
    <>
      <PageHeader title="Discador" description="Ligue e atenda com o seu WhatsApp, direto do navegador. Deixe esta aba aberta para receber ligações." />
      {dialerLines.length === 0 ? (
        <Card>
          <EmptyState icon={<PhoneOutgoing size={18} />} title="Nenhum número conectado" action={<Link href="/painel/numeros" className={buttonClass()}>Ver números</Link>}>
            Conecte um número de WhatsApp para começar a ligar.
          </EmptyState>
        </Card>
      ) : (
        <div className="py-2"><Dialer lines={dialerLines} demo={DEMO} /></div>
      )}
    </>
  );
}
