// Luxor
import { City } from "./City.js";
import { betterSignposting } from "../UpgradeManager/BetterSignposting.js";

export const Luxor = new City(
    "Luxor",
    500000,
    [betterSignposting],
    "Egypt",
    "Africa",
    1,
    "Luxor's Karnak Temple complex is the largest ancient religious site in the world, built up by around 30 pharaohs over 2,000 years.",
    false
);
