/** "5511940028922" → "+55 11 94002-8922" (Brazil); other countries just get a "+". */
export function formatPhone(digits: string): string {
  const d = digits.replace(/\D/g, "");
  const br = /^55(\d{2})(\d{4,5})(\d{4})$/.exec(d);
  return br ? `+55 ${br[1]} ${br[2]}-${br[3]}` : d ? `+${d}` : "";
}
