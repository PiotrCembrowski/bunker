/**
 * Ported model kit (from reference/three/lastshelter-models.js and
 * lastshelter-scenes.js). Builders return plain three.js objects backed by
 * shared geometry/material caches.
 */
export { C, GLOW_HEX } from './palette';
export { srand, rnd, rr } from './rand';
export { mat, uniqueMat, isGlowMaterial, materialCacheSize, type MatOpts } from './materials';
export { geometryCacheSize } from './geometry';
export { at, box, cone, cyl, grp, ico, mesh, rbox, rock, sph, tor } from './primitives';
export { homeowner, mo, cat, type HomeownerParts } from './characters';
export { house, shed, fence, tree, bush, dirtPile, hole, wheelbarrow, ghostDerrick, pumpJack, type PumpJackParts } from './yard';
export { ClockProp, clock3d } from './clock';
export {
  LAYERS,
  SOIL_ENV,
  layerById,
  layerIndex,
  soilBlockParts,
  brokenBlockParts,
  cavityParts,
  soilBlock,
  brokenBlock,
  cavity,
  partsToGroup,
  type LayerId,
  type SoilLayer,
  type Part,
  type CavityKind,
} from './soil';
export { room, roomShell, roomProps, goldToilet, barrelProp, ROOM_KINDS, ROOM_DIMS, type RoomKind, type Tier, type RoomHandles } from './rooms';
export {
  item,
  radio,
  ITEM_MODELS,
  TREASURE_MODELS,
  CURRENCY_MODELS,
  TOOL_MODELS,
  type ItemModel,
  type TreasureModel,
  type ToolModel,
  type CurrencyModel,
} from './items';
export { diorama, type DioramaOpts, type DioramaHandles, type DioramaRoomBounds } from './diorama';
export { yardLayout, DESKTOP_YARD, type YardLayoutOpts, type YardHandles } from './yardLayout';
