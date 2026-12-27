export * from './lab.js';
import { worlds, WORLDS } from './worlds.js';
import { appShop } from './shop.js';
/** The page of the app calls game(); it starts the last world. In the app some worlds are bought (shop.js); in a browser there is no shop. */
export const game = (o) => worlds({ ...o, shop: o.shop === undefined ? appShop() : o.shop });
export { worlds, WORLDS };
export * as voice from './voice.js'; // for tests
export { joinSaves, takeIn, joinWorld, packSave } from './sync.js';
