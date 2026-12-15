import { getDb } from "../src/lib/db";
import { maintenance } from "../src/lib/numbers";
import { getAbacatePay, getHasos } from "../src/lib/services";

console.log(await maintenance(getDb(), getAbacatePay(), getHasos()));
process.exit(0);
