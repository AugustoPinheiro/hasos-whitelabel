import type { HasosCall } from "./hasos";
import type { NumberRow } from "./numbers";
import type { Connection } from "./status";
import { getHasos } from "./services";

export type Line = { number: NumberRow; connection: Connection; phone: string };
export type LineCall = HasosCall & { line: Line };

/** Live WhatsApp status of each number (a failed lookup shows as UNKNOWN). */
export async function loadLines(numbers: NumberRow[]): Promise<Line[]> {
  const hasos = getHasos();
  return Promise.all(
    numbers.map(async (number) => {
      if (!number.hasosInstanceId || number.status === "checkout") return { number, connection: "UNKNOWN" as Connection, phone: "" };
      const live = await hasos.instance(number.hasosInstanceId).catch(() => ({ status: "UNKNOWN", phone: "" }));
      return { number, connection: (live.status as Connection) ?? "UNKNOWN", phone: live.phone ?? "" };
    }),
  );
}

/** Calls of every line, newest first. */
export async function loadCalls(lines: Line[], limit = 200): Promise<LineCall[]> {
  const hasos = getHasos();
  const lists = await Promise.all(
    lines
      .filter((l) => l.number.hasosInstanceId)
      .map(async (line) => (await hasos.calls(line.number.hasosInstanceId!).catch(() => [])).map((c) => ({ ...c, line }))),
  );
  return lists.flat().sort((a, b) => +new Date(b.startedAt) - +new Date(a.startedAt)).slice(0, limit);
}

export const answered = (c: HasosCall) => (c.durationSec ?? 0) > 0;
export const fmtDuration = (s?: number | null) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "—");
