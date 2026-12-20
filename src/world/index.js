import { createBuilder } from './builder.js';
import { buildLockersAndUtility, buildHallShellAndGian1 } from './zones/gian1.js';
import { buildUnderStairWC, buildStairsAndConnecting } from './zones/wcStairs.js';
import { buildGian2AndMezzanine } from './zones/gian2.js';
import { buildGian3AndBackyard } from './zones/gian3.js';
import { buildDomBoxes } from './zones/domBoxes.js';
import { buildFrontBarAndWarehouse } from './zones/frontAndBar.js';
import { buildParkingSkyAndStreet } from './zones/parkingAndStreet.js';

export function buildCafe(makeCanvas) {
  const b = createBuilder(makeCanvas);
  buildLockersAndUtility(b);
  buildUnderStairWC(b);
  buildHallShellAndGian1(b);
  buildStairsAndConnecting(b);
  buildGian2AndMezzanine(b);
  buildGian3AndBackyard(b);
  buildDomBoxes(b);
  buildFrontBarAndWarehouse(b);
  buildParkingSkyAndStreet(b);
  return b.finish();
}
