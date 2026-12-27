import { TICKS } from '../constants';
import { DemoItem } from './types';

type UserData = NonNullable<DemoItem['UserData']>;

const NEW: UserData = { PlaybackPositionTicks: 0, Played: false, IsFavorite: false };

/** Like Jellyfin, which takes the first and last minutes for not started and finished. */
const STARTED = 0.05;
const FINISHED = 0.9;

/** What was changed since the page was loaded. Nothing of it is kept any longer. */
const changes = new Map<string, UserData>();

export const forgetUserData = () => changes.clear();

export const userDataOf = (item: DemoItem): UserData =>
    changes.get(item.Id) ?? { ...NEW, ...item.UserData };

function change(item: DemoItem, next: Partial<UserData>) {
    changes.set(item.Id, { ...userDataOf(item), ...next });
}

export const markFavorite = (item: DemoItem, IsFavorite: boolean) => change(item, { IsFavorite });

export function markPlayed(item: DemoItem, Played: boolean) {
    change(item, { Played, PlaybackPositionTicks: 0, PlayedPercentage: 0 });
}

/** Keeps where a video was left. Songs always start from the beginning. */
export function keepPosition(item: DemoItem, ticks: number) {
    const length = item.RunTimeTicks ?? 0;

    if (item.MediaType !== 'Video' || length < TICKS) {
        return;
    }

    const part = ticks / length;

    if (part > FINISHED) {
        markPlayed(item, true);
    } else if (part < STARTED) {
        change(item, { PlaybackPositionTicks: 0, PlayedPercentage: 0 });
    } else {
        change(item, { PlaybackPositionTicks: ticks, PlayedPercentage: part * 100 });
    }
}
