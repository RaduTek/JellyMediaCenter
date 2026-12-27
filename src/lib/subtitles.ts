import { useSyncExternalStore } from 'react';
import { createFlag } from './flag';
import { clamp } from './math';

/** Whether subtitles are enabled by default when playing a video. */
export const subtitlesEnabled = createFlag('jmc.subtitles', true);

/** How subtitles are set off from the video behind them. */
export type SubtitleStyle = 'shadow' | 'background';

/** Size of subtitles, in percent of the default. */
export const SUBTITLE_SIZE = { min: 50, max: 200, step: 10 };

/** Opacity of the subtitle background, in percent. */
export const SUBTITLE_OPACITY = { min: 0, max: 100, step: 10 };

const DEFAULT_SIZE = 100;
const DEFAULT_OPACITY = 70;
const STYLES: string[] = ['shadow', 'background'] satisfies SubtitleStyle[];

const SIZE_KEY = 'jmc.subtitleSize';
const STYLE_KEY = 'jmc.subtitleStyle';
const OPACITY_KEY = 'jmc.subtitleOpacity';
const BOLD_KEY = 'jmc.subtitleBold';

export interface SubtitleSettings {
    size: number;
    style: SubtitleStyle;
    opacity: number;
    bold: boolean;
}

function readSize(): number {
    const kept = localStorage.getItem(SIZE_KEY);

    if (kept === null) {
        return DEFAULT_SIZE;
    }

    const parsed = Number(kept);

    if (Number.isNaN(parsed)) {
        return DEFAULT_SIZE;
    }

    return clamp(parsed, SUBTITLE_SIZE.min, SUBTITLE_SIZE.max);
}

function readStyle(): SubtitleStyle {
    const kept = localStorage.getItem(STYLE_KEY);

    return kept && STYLES.includes(kept) ? (kept as SubtitleStyle) : 'shadow';
}

function readOpacity(): number {
    const kept = localStorage.getItem(OPACITY_KEY);

    if (kept === null) {
        return DEFAULT_OPACITY;
    }

    const parsed = Number(kept);

    if (Number.isNaN(parsed)) {
        return DEFAULT_OPACITY;
    }

    return clamp(parsed, SUBTITLE_OPACITY.min, SUBTITLE_OPACITY.max);
}

function readBold(): boolean {
    return localStorage.getItem(BOLD_KEY) === 'on';
}

const listeners = new Set<() => void>();

let current: SubtitleSettings = {
    size: readSize(),
    style: readStyle(),
    opacity: readOpacity(),
    bold: readBold(),
};

function update(patch: Partial<SubtitleSettings>) {
    current = { ...current, ...patch };
    listeners.forEach((listener) => listener());
}

export const subtitleSize = () => current.size;

export function setSubtitleSize(percent: number) {
    const next = clamp(percent, SUBTITLE_SIZE.min, SUBTITLE_SIZE.max);

    localStorage.setItem(SIZE_KEY, String(next));
    update({ size: next });
}

export const subtitleStyle = () => current.style;

export function setSubtitleStyle(style: SubtitleStyle) {
    localStorage.setItem(STYLE_KEY, style);
    update({ style });
}

export const subtitleOpacity = () => current.opacity;

export function setSubtitleOpacity(percent: number) {
    const next = clamp(percent, SUBTITLE_OPACITY.min, SUBTITLE_OPACITY.max);

    localStorage.setItem(OPACITY_KEY, String(next));
    update({ opacity: next });
}

export const subtitleBold = () => current.bold;

export function setSubtitleBold(bold: boolean) {
    localStorage.setItem(BOLD_KEY, bold ? 'on' : 'off');
    update({ bold });
}

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
}

const snapshot = () => current;

export const useSubtitleSettings = () => useSyncExternalStore(subscribe, snapshot);
