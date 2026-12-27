/** The narrowest tablets are about 600 CSS pixels wide, phones stay below that. */
const PHONE_WIDTH = 600;

/** A small screen used with a finger, however it is held. */
export const onPhone =
    matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < PHONE_WIDTH;
