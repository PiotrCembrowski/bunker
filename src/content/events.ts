import { EVENTS, type EventId } from '../game/config';
import type { ActiveEvent, DenyReason } from '../game/types';
import type { ItemModel } from '../world/kit/items';

export interface ChoiceCopy {
  label: string;
  /** Small line under the label. */
  sub: string;
  /** Price or payout on the right, e.g. "−$200". */
  amount?: string;
}

export interface EventCopy {
  /** The prop on the card: the valve radio, or an item. */
  prop: 'radio' | ItemModel;
  /** Pill at the top left, e.g. "On air". */
  badge: string;
  /** Small coloured line above the title. */
  kicker: string;
  title: string;
  quote: string;
  /** Effect chips: tone "bad" (coral) or "good" (turquoise). */
  chips: { text: string; tone: 'bad' | 'good' }[];
  choices: [ChoiceCopy, ChoiceCopy];
  /** What happened, per choice. */
  outcomes: [string, string];
}

const money = (n: number) => `$${n.toLocaleString('en-US')}`;
const tiles = (n: number) => `${n} tile${n === 1 ? '' : 's'}`;

/** Copy for the event card. `goldValue` is what selling all gold pays right now. */
export function eventCopy(e: ActiveEvent, o: { gold: number; goldValue: number; pump: boolean }): EventCopy {
  switch (e.id) {
    case 'radio': {
      const bad = e.shift > 0;
      return {
        prop: 'radio',
        badge: 'On air',
        kicker: 'Civil defence radio · 640 AM',
        title: bad ? 'The clock has moved forward' : 'The clock has moved back',
        quote: bad
          ? '“Residents are advised to remain calm, stock up on tinned peaches and, under no circumstances, dig under the gas line.”'
          : '“Talks have resumed. Someone apologised. Residents may unclench, slightly, but should keep digging.”',
        chips: [
          bad ? { text: 'Clock −1 minute', tone: 'bad' } : { text: 'Clock +1 minute', tone: 'good' },
          { text: 'Peaches on sale today', tone: 'good' },
        ],
        choices: [
          { label: 'Stock up on peaches', sub: `+${EVENTS.radio.peachesBonus}% survival rating`, amount: `−${money(EVENTS.radio.peachesCost)}` },
          { label: 'Turn it off, keep digging', sub: 'No change. Probably fine.' },
        ],
        outcomes: [
          'Forty tins of peaches, alphabetised by syrup. You feel prepared, and slightly sticky.',
          'You switch it off mid-jingle. The silence is very reassuring for about a minute.',
        ],
      };
    }
    case 'neighbour':
      return {
        prop: 'key',
        badge: 'Knock knock',
        kicker: 'At the hatch · Number 12',
        title: 'The neighbour wants in',
        quote: '“I saw the digging. I brought a casserole and my savings. I can sleep anywhere. I’ve slept in a canoe.”',
        chips: [
          { text: `+${EVENTS.neighbour.bonus}% survival`, tone: 'good' },
          { text: `+${money(EVENTS.neighbour.gift)} gift`, tone: 'good' },
          { text: 'Takes a bed', tone: 'bad' },
        ],
        choices: [
          { label: 'Let them in', sub: `+${EVENTS.neighbour.bonus}% survival, takes a bed`, amount: `+${money(EVENTS.neighbour.gift)}` },
          { label: 'Pretend you’re out', sub: 'Stand very still. No change.' },
        ],
        outcomes: [
          'They hand over the casserole and the money and take the top bunk without asking. Fair enough.',
          'You hold your breath behind the hatch. Eventually they leave the casserole on the step. You eat it.',
        ],
      };
    case 'caveIn':
      return {
        prop: 'pickaxe',
        badge: 'Rumble',
        kicker: 'Down the shaft',
        title: 'Cave-in!',
        quote: 'Some of the tunnel has decided it would rather be soil again. It is creaking about it.',
        chips: [{ text: `${tiles(e.tiles.length)} at risk`, tone: 'bad' }],
        choices: [
          { label: 'Shore it up', sub: 'Planks, props and swearing. The tunnel holds.', amount: `−${money(EVENTS.caveIn.shoreCost)}` },
          { label: 'Let it fall', sub: `${tiles(e.tiles.length)} fill back in` },
        ],
        outcomes: [
          'You prop it up with planks and optimism. The ceiling stops talking.',
          `With a polite thud, ${tiles(e.tiles.length)} fill back in. You’ll have to dig them again.`,
        ],
      };
    case 'flood':
      return {
        prop: 'pump',
        badge: 'Drip',
        kicker: 'Down the shaft',
        title: 'Groundwater rising',
        quote: 'Water is seeping through the clay. It is cold, brown and has opinions about your boots.',
        chips: [{ text: `${tiles(e.tiles.length)} at risk`, tone: 'bad' }],
        choices: o.pump
          ? [
              { label: 'Pump it out', sub: 'Your pump handles it. No charge.', amount: 'Free' },
              { label: 'Let it seep', sub: `${tiles(e.tiles.length)} flood` },
            ]
          : [
              { label: 'Bail it out', sub: 'Buckets. Lots of buckets.', amount: `−${money(EVENTS.flood.bailCost)}` },
              { label: 'Let it seep', sub: `${tiles(e.tiles.length)} flood. A pump drains them.` },
            ],
        outcomes: [
          o.pump ? 'The pump gurgles happily. Dry again in minutes.' : 'You hire two teenagers with buckets. They do not stop talking. The tunnel is dry.',
          `${tiles(e.tiles.length)} turn into paddling pools. A pump from the Tool shed will drain them.`,
        ],
      };
    case 'goldSpike':
      return {
        prop: 'ingot',
        badge: 'Market news',
        kicker: 'Civil defence radio · Business hour',
        title: 'Gold price spike',
        quote: '“Investors are panic-buying gold, tinned goods and, for some reason, garden gnomes.”',
        chips: [
          { text: `Gold +${Math.round(EVENTS.goldSpike.rise * 100)}% today`, tone: 'good' },
          { text: 'Back to normal tomorrow', tone: 'bad' },
        ],
        choices: [
          { label: o.gold ? `Sell all ${o.gold} gold` : 'Sell all gold', sub: o.gold ? 'At today’s spiked price' : 'You have no gold to sell', amount: o.gold ? `+${money(o.goldValue)}` : undefined },
          { label: 'Hold', sub: 'Rooms need gold. Keep digging.' },
        ],
        outcomes: ['Mo pays up, muttering about “the markets”. Your pockets are pleasantly heavy.', 'You keep your gold. It looks lovely in the jar.'],
      };
  }
}

/** Why a choice is greyed out. */
export function choiceDenied(id: EventId, reason: DenyReason | undefined): string {
  if (reason === 'noBed') return 'No spare bed. Build or upgrade the bunk room.';
  if (reason === 'noShelf') return 'No pantry shelf free. Build or upgrade Food & garden.';
  if (reason === 'nothing' && id === 'goldSpike') return 'No gold to sell.';
  if (reason === 'cash') return 'Not enough cash.';
  return 'Not possible right now.';
}
