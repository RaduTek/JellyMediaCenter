import { createFlag } from './flag';

/** The system asks for less motion: things change at once instead of travelling. */
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Whether the backdrop sheets of light drift and pulse, or stand still. */
export const animatedBackdrop = createFlag('jmc.animatedBackdrop', true);
