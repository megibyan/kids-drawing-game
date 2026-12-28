// The index on the page's edge: one dot per scene, plain links to the scenes' own anchors, so they work without this file.
// The trip is scenes.js's business (it answers every such link); this file only says which dot is "here".
import { listen, heading, sceneOf } from './scenes.js';
const tabs = [...document.querySelectorAll('.tabs a')];
function here() {
  const now = heading();
  for (const a of tabs) { if (sceneOf(a.hash) === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
}
listen(here);
here();
