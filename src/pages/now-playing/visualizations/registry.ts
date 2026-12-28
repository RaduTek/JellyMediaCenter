import { barsPreset } from './bars';
import { fireStormPreset } from './fireStorm';
import { oceanMistPreset } from './oceanMist';
import { scopePreset } from './scope';
import { VisualizationGroup, VisualizationPreset } from './types';

export const GROUPS: VisualizationGroup[] = [
    {
        id: 'bars-and-waves',
        name: 'Bars and Waves',
        presets: [barsPreset, oceanMistPreset, fireStormPreset, scopePreset],
    },
];

export const PRESETS: VisualizationPreset[] = GROUPS.flatMap((group) => group.presets);

export function findPreset(id: string): VisualizationPreset {
    const match = PRESETS.find((preset) => preset.id === id);

    return match ?? PRESETS[0];
}

export function stepPreset(id: string, delta: number): VisualizationPreset {
    const index = PRESETS.findIndex((preset) => preset.id === id);
    const base = index === -1 ? 0 : index;
    const next = (base + delta + PRESETS.length) % PRESETS.length;

    return PRESETS[next];
}
