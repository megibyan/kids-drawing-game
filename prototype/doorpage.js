import { openDoor, doorPlan } from './door.js';
window.log=[]; window.doorPlan=doorPlan;
window.show=(cur,worlds)=>{ if(window.D) D.close(); window.D=openDoor(document.getElementById('h'),{worlds:worlds||[],current:cur,pick:(a,b)=>log.push(['pick',a,b]),close:()=>log.push(['close'])}); };
show({world:'xmas',place:'room'});
