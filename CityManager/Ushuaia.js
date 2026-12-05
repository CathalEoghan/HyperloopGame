// Ushuaia
import { City } from "./City.js";
import { thermalWearStore } from "../DevelopmentManager/ThermalWearStore.js";

export const Ushuaia = new City(
    "Ushuaia",
    82000,
    [thermalWearStore],
    "Argentina",
    "South America",
    1,
    "Ushuaia calls itself 'the end of the world': it's the southernmost city on Earth, and most cruises to Antarctica, around 1,000 km away, set off from its harbour.",
    true
);
