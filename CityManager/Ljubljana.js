
// Ljubljana
import { City } from "./City.js";
import { improvedCyclingInfrastructure } from "../UpgradeManager/ImprovedCyclingInfrastructure.js";

export const Ljubljana = new City(
    "Ljubljana",
     500000,
    [improvedCyclingInfrastructure],
    "Slovenia",
    "Europe",
    1,
    "Ljubljana is home to the world's oldest known wooden wheel, about 5,150 years old, found in the nearby Ljubljana Marshes.",
    false
);