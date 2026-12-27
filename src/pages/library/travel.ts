import { createContext } from 'react';

/** Tabs and their contents travel together. */
export const TRAVEL = { duration: 600, easing: 'cubic-bezier(.3, .1, .15, 1)' };

/** How far contents fly, in layout pixels: half the screen. */
export const FLIGHT = 683;

/**
 * Which way the tabs went to get here: 1 to a later tab, -1 to an earlier one, 0 when just
 * arriving.
 */
export const Way = createContext(0);
