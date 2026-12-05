import type { RoomId, RoomTier } from '../game/config';

export interface RoomContent {
  name: string;
  /** Card label where space is tight. */
  short: string;
  /** Sheet subline, e.g. "Living quarters". */
  kind: string;
  /** A third stat beside survival and comfort. */
  stat: { label: string; values: readonly [string, string, string] };
  comfort: readonly [string, string, string];
  /** One dry line per tier. */
  blurbs: readonly [string, string, string];
}

export const TIER_NAME: Record<RoomTier, string> = { 1: 'Makeshift', 2: 'Solid', 3: 'High-tech' };
export const TIER_NUMERAL: Record<RoomTier, string> = { 1: 'I', 2: 'II', 3: 'III' };

export const ROOM_CONTENT: Record<RoomId, RoomContent> = {
  airlock: {
    name: 'Airlock',
    short: 'Airlock',
    kind: 'Front door',
    stat: { label: 'Seal', values: ['Duct tape', 'Steel', 'Vault'] },
    comfort: ['Draughty', 'Snug', 'Hermetic'],
    blurbs: [
      'A hatch, a ladder and a strongly worded sign. Every bunker starts here.',
      'A proper wheel door. Turning it feels important.',
      'Pressure seals, a decontamination mist and a doorbell that plays a little tune.',
    ],
  },
  bunks: {
    name: 'Bunk room',
    short: 'Bunks',
    kind: 'Living quarters',
    stat: { label: 'Beds', values: ['2', '4', '4'] },
    comfort: ['Meh', 'Decent', 'Luxe'],
    blurbs: [
      'Two crates, two blankets, one very bare bulb. It counts.',
      'Steel bunks and proper lockers. Room for a guest, or the neighbour.',
      'Sealed sleep pods with their own air supply and night lights.',
    ],
  },
  food: {
    name: 'Food & hydroponic garden',
    short: 'Food & garden',
    kind: 'Pantry and greens',
    stat: { label: 'Peach shelves', values: ['1', '2', '3'] },
    comfort: ['Tinned', 'Fresh-ish', 'Gourmet'],
    blurbs: [
      'Shelves of tinned peaches and one hopeful pot of basil.',
      'Grow lights, real lettuce and a strict no-peaches-before-noon policy.',
      'A humming hydroponic wall. The tomatoes have names.',
    ],
  },
  water: {
    name: 'Water filtration',
    short: 'Water',
    kind: 'Plumbing',
    stat: { label: 'Litres a day', values: ['20', '60', '150'] },
    comfort: ['Gritty', 'Clear', 'Sparkling'],
    blurbs: [
      'A barrel, a funnel and a sock of charcoal. Do not ask about the sock.',
      'A real filter tank with a gauge that mostly points at "fine".',
      'Triple-stage filtration. It also does fizzy.',
    ],
  },
  generator: {
    name: 'Generator',
    short: 'Generator',
    kind: 'Power',
    stat: { label: 'Power', values: ['2 kW', '5 kW', '9 kW'] },
    comfort: ['Loud', 'Humming', 'Silent'],
    blurbs: [
      'Burns a barrel of oil a day and complains about it constantly.',
      'Insulated, vented and only slightly louder than a lawnmower.',
      'Whisper-quiet, efficient and very proud of itself. Still drinks oil.',
    ],
  },
  air: {
    name: 'Air filtration',
    short: 'Air filtration',
    kind: 'Ventilation',
    stat: { label: 'Filters', values: ['1', '3', '6'] },
    comfort: ['Stuffy', 'Fresh', 'Alpine'],
    blurbs: [
      'A desk fan pointed at a vent. Optimism does the rest.',
      'Proper scrubbers. You can breathe without thinking about it.',
      'Hospital-grade air with a faint smell of pine, for morale.',
    ],
  },
  medical: {
    name: 'Medical bay',
    short: 'Medical bay',
    kind: 'First aid',
    stat: { label: 'Beds', values: ['1', '1', '2'] },
    comfort: ['Plasters', 'Clinic', 'Hospital'],
    blurbs: [
      'A first aid kit, a cot and a book called "So You’ve Been Bitten".',
      'A real exam bed, sterile cupboards and a reassuring beep.',
      'Diagnostic pods. They are polite about your blood pressure.',
    ],
  },
  workshop: {
    name: 'Workshop',
    short: 'Workshop',
    kind: 'Repairs',
    stat: { label: 'Fix rate', values: ['Slow', 'Steady', 'Fast'] },
    comfort: ['Splintery', 'Tidy', 'Showroom'],
    blurbs: [
      'A bench, a hammer and a jar of screws that are all the wrong size.',
      'Pegboard, power tools and labels on everything.',
      'A robot arm that hands you the right screwdriver first time.',
    ],
  },
  comms: {
    name: 'Comms room',
    short: 'Comms room',
    kind: 'Radio',
    stat: { label: 'Range', values: ['Street', 'County', 'Orbit'] },
    comfort: ['Crackly', 'Clear', 'Crisp'],
    blurbs: [
      'A valve radio that picks up two stations and a lot of opinions.',
      'A proper rig with headphones and a map covered in pins.',
      'Satellite uplink. You can hear the weather report from space.',
    ],
  },
  arcade: {
    name: 'Arcade',
    short: 'Arcade',
    kind: 'Luxury',
    stat: { label: 'Cabinets', values: ['1', '2', '4'] },
    comfort: ['Fun', 'Very fun', 'Unhealthy'],
    blurbs: [
      'One cabinet. You hold the high score, and also all the other scores.',
      'Two cabinets and a stool that spins. Morale is up.',
      'A full row of blinking machines. Nobody is sleeping.',
    ],
  },
  cinema: {
    name: 'Mini cinema',
    short: 'Mini cinema',
    kind: 'Luxury',
    stat: { label: 'Seats', values: ['2', '4', '6'] },
    comfort: ['Cosy', 'Plush', 'Velvet'],
    blurbs: [
      'A projector, a bedsheet and a strict ban on disaster films.',
      'Reclining seats and a popcorn machine that works on the second try.',
      'Velvet rows, surround sound and an usher who is also you.',
    ],
  },
  toilet: {
    name: 'Gold-plated toilet',
    short: 'Gold toilet',
    kind: 'Luxury',
    stat: { label: 'Carats', values: ['9', '18', '24'] },
    comfort: ['Regal', 'Imperial', 'Absurd'],
    blurbs: [
      'Gold-plated. Cold in the mornings. Worth it.',
      'Heated seat, gold everything. A throne for the end of days.',
      'It plays fanfare. There is no turning it off.',
    ],
  },
};

export const VERDICT_CONTENT = {
  optimistic: { title: 'Optimistic', line: 'You have a hole and a positive attitude.' },
  gettingBy: { title: 'Getting by', line: 'Damp, but alive. The peaches will last a week.' },
  cosy: { title: 'Cosy survivor', line: 'Warm, fed and slightly smug about it.' },
  royalty: { title: 'Bunker royalty', line: 'The apocalypse is happening to other people.' },
} as const;
