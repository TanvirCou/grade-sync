export type Tone = 'pine' | 'sky' | 'marigold' | 'brick' | 'plum';

const TONES: Tone[] = ['pine', 'sky', 'marigold', 'brick', 'plum'];

// Written out in full so Tailwind can find the class names.
export const toneFill: Record<Tone, string> = {
  pine: 'bg-pine-tint text-pine-deep',
  sky: 'bg-sky-tint text-sky-deep',
  marigold: 'bg-marigold-tint text-marigold-deep',
  brick: 'bg-brick-tint text-brick-deep',
  plum: 'bg-plum-tint text-plum-deep',
};

export const toneMark: Record<Tone, string> = {
  pine: 'bg-pine',
  sky: 'bg-sky',
  marigold: 'bg-marigold',
  brick: 'bg-brick',
  plum: 'bg-plum',
};

// The same name always gets the same colour, on every screen.
export const toneFor = (name: string): Tone => {
  let sum = 0;
  for (const char of name) sum = (sum * 31 + char.charCodeAt(0)) % 9973;
  return TONES[sum % TONES.length];
};
