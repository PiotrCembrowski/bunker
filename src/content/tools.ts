import type { ToolId } from '../game/config';

export interface ToolContent {
  name: string;
  /** Model id in world/kit `item()`. */
  model: string;
  blurb: string;
}

export const TOOL_CONTENT: Record<ToolId, ToolContent> = {
  shovel: { name: 'Steel shovel', model: 'shovel', blurb: 'Honest, reliable and very slow in rock.' },
  pickaxe: { name: 'Pickaxe', model: 'pickaxe', blurb: 'Cracks rock in four swings. Also opens jars.' },
  jackhammer: { name: 'Jackhammer', model: 'jackhammer', blurb: 'Deep rock, meet your match. Neighbours, meet earplugs.' },
  excavator: { name: 'Mini excavator', model: 'excavator', blurb: 'Three tiles a scoop. Technically a toy for grown-ups.' },
  rig: { name: 'Drilling rig', model: 'rig', blurb: 'Goes through bedrock and reaches the oil.' },
};
