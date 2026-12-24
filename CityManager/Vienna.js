
// Vienna
import { City } from "./City.js";
import { watchStore } from "../DevelopmentManager/WatchStore.js";

export const Vienna = new City(
    "Vienna",
    2900000,
    [watchStore],
    "Austria",
    "Europe",
    2,
    "The Karl-Marx-Hof is over one kilometer long and spans four tram stops, and it's often called the longest single residential building in the world.",
    false
);