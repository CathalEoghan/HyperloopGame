
// Prague
import { City } from "./City.js";
import { beerStore } from "../DevelopmentManager/BeerStore.js";

export const Prague = new City(
    "Prague",
    2300000,
    [beerStore],
    "Czechia",
    "Europe",
    2,
    "Charles IV laid the first stone of Prague's Charles Bridge on 9 July 1357 at 5:31 AM. The date and time, 1357 9/7 5:31, form the palindrome 135797531, chosen to protect the bridge against floods and wars.",
    false
);