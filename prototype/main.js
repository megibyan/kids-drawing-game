export * from './lab.js';
export { worlds as game, worlds, WORLDS } from './worlds.js'; // the page of the app calls game(); it now starts the last world
export * as voice from './voice.js'; // for tests
export { joinSaves, takeIn, joinWorld, packSave } from './sync.js';
