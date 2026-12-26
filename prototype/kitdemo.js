// The example world under its own name, so that the kit can be tested while garden, wild and dress are being built. Not in the app.
import { stubWorld } from './stub-world.js';
import { PIC } from './worldkit.js';
export const kitdemoWorld = stubWorld({ id: 'kitdemo', name: 'Garden', icon: () => PIC.door });
