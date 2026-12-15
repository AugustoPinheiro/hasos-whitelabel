import { abacatePayClient, type AbacatePayApi } from "./abacatepay";
import { hasosClient, type HasosApi } from "./hasos";
import { DEMO, demoAbacatePay, demoHasos } from "./demo";

/** Shared API clients for the app (tests build their own fakes). */
let hasos: HasosApi | undefined;
let abacate: AbacatePayApi | undefined;

export const getHasos = () => (hasos ??= DEMO ? demoHasos() : hasosClient());
export const getAbacatePay = () => (abacate ??= DEMO ? demoAbacatePay() : abacatePayClient());
