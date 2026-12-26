// Every picture of dress-tune.js on one sheet: node t_tune_pics.mjs -> out/tune.png
import { open } from './kit_test.mjs';
const T = await open({ world: 'tunepics', size: '1000x1180', name: 'tune', wait: false });
await T.z(400);
await T.pic('all');
await T.end();
process.exit(0);
