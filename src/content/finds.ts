import type { FindId, LayerId, Rarity } from '../game/config';

export interface FindContent {
  name: string;
  /** Model id in world/kit `item()`. */
  model: string;
  /** One dry line for the toast and Treasure popup. */
  joke: string;
}

export const FIND_CONTENT: Record<FindId, FindContent> = {
  coins: { name: 'Coins', model: 'coins', joke: 'Legal tender, technically. Mostly lint.' },
  caps: { name: 'Bottle caps', model: 'caps', joke: 'Someone was saving these for something. They never said what.' },
  rocket: { name: 'Tin rocket toy', model: 'rocket', joke: 'Made it further underground than it ever made it into space.' },
  key: { name: 'Rusty key', model: 'key', joke: 'Opens nothing you own. Possibly the gate to a much nicer bunker.' },
  jewellery: { name: 'Lost jewellery', model: 'ring', joke: 'Engraved "Forever". Found in the compost.' },
  pottery: { name: 'Antique pottery', model: 'pottery', joke: 'Ancient, handmade and only slightly full of worms.' },
  helmet: { name: 'War-era helmet', model: 'helmet', joke: 'Already tested for falling debris. Passed, mostly.' },
  watch: { name: 'Pocket watch', model: 'watch', joke: 'Stopped at a quarter to midnight. Rude.' },
  capsule: { name: 'Time capsule', model: 'capsule', joke: 'A letter from 1974 hoping things have calmed down by now.' },
  fossil: { name: 'Ammonite fossil', model: 'fossil', joke: 'It survived the last extinction. Take notes.' },
  gem: { name: 'Rare gem', model: 'gem', joke: 'Very shiny. Mo will say it is "only quite shiny".' },
  safe: { name: 'Buried safe', model: 'safe', joke: 'Heavy, locked and full of someone else’s optimism.' },
  chest: { name: 'Buried treasure chest', model: 'chest', joke: 'Somebody hid this in the rock layer a very long time ago. Finders keepers.' },
  nugget: { name: 'Gold nugget', model: 'nugget', joke: 'Straight into the stash. Do not tell the neighbours.' },
  vein: { name: 'Gold vein', model: 'vein', joke: 'Three bars’ worth of “I told you so”.' },
  oil: { name: 'Oil pocket', model: 'oil', joke: 'Black, glossy and smells like independence. Needs a derrick.' },
};

export const RARITY_LABEL: Record<Rarity, string> = {
  common: 'Common',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
};

export const LAYER_NAME: Record<LayerId, string> = {
  topsoil: 'Topsoil',
  clay: 'Clay',
  rock: 'Rock',
  deepRock: 'Deep rock',
  bedrock: 'Bedrock',
};

/** Status-card flavour shown after an empty tile, per layer. */
export const LAYER_HINT: Record<LayerId, string> = {
  topsoil: 'Shallow layers hide junk worth selling. Deeper ones hide gold.',
  clay: 'Clay holds groundwater. Flooded tiles need a pump.',
  rock: 'Rock is slow going with a shovel. A pickaxe cracks it in four.',
  deepRock: 'Gold country. Nuggets go straight into your stash.',
  bedrock: 'Only a drilling rig gets through bedrock. Oil sleeps down here.',
};
