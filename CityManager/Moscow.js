
// Moscow
import { City } from "./City.js";
import { integratedMetroSystem } from "../UpgradeManager/IntegratedMetroSystem.js";

export const Moscow = new City(
    "Moscow",
    21500000,
    [integratedMetroSystem],
    "Russia",
    "Europe",
    3,
    "Some of Moscow's stray dogs have learned to ride the metro. Using smell and hearing, they board particular trains, sometimes take a nap, and get off at stations known for food scraps.",
    false
);