import { BUNKER, type ToolId } from '../game/config';

export interface ToolContent {
  name: string;
  /** Model id in world/kit `item()`. */
  model: string;
  blurb: string;
}

export const TOOL_CONTENT: Record<ToolId, ToolContent> = {
  shovel: { name: 'Steel shovel', model: 'shovel', blurb: 'Topsoil and clay. Honest work.' },
  pickaxe: { name: 'Pickaxe', model: 'pickaxe', blurb: 'Cracks rock four times faster than a shovel. Also opens jars.' },
  jackhammer: { name: 'Jackhammer', model: 'jackhammer', blurb: 'Deep rock and gold veins. Neighbours, meet earplugs.' },
  excavator: { name: 'Mini excavator', model: 'excavator', blurb: 'Clears three tiles per scoop.' },
  rig: {
    name: 'Drilling rig',
    model: 'rig',
    blurb: `Breaks bedrock: oil pockets, and +${BUNKER.bedrockBonus}% survival past ${BUNKER.bedrockBonusDepth} m.`,
  },
};
