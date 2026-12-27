import { backBy } from '../../lib/router';

/** Closes the wizard from its first, second or third page. */
export const leave = (step: number) => backBy(step, 'setup');
