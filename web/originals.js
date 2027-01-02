// Finds the record a monster file names, such as ['hayward.dat', 'Wolf']. Apart from monsters.js, so a file can be checked before every monster is built.
import { hayward, hayward2 } from './forest-data.js';

const RECORDS = { 'hayward.dat': hayward, 'hayward2.dat': hayward2 };
export const original = ([file, name]) => RECORDS[file]?.find(m => m.name === name);
