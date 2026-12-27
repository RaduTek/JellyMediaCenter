import { PausedDisc } from '../../icons';

export const PausedBadge = ({ on }: { on: boolean }) => (
    <PausedDisc className={on ? 'np-paused on' : 'np-paused'} aria-hidden />
);
