import { abacatePayClient, type AbacatePayApi } from "./abacatepay";
import { hasosClient, type HasosApi } from "./hasos";

/** Shared API clients for the app (tests build their own fakes). */
let hasos: HasosApi | undefined;
let abacate: AbacatePayApi | undefined;

export const getHasos = () => (hasos ??= hasosClient());
export const getAbacatePay = () => (abacate ??= abacatePayClient());
