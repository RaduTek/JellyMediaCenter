/** When the song info bar is shown during visualizations, matching Windows Media Center. */
export type VisualizationSongInfo = 'edges' | 'always' | 'never';

const MODES: string[] = ['edges', 'always', 'never'] satisfies VisualizationSongInfo[];
const PRESET_KEY = 'jmc.visualization';
const INFO_KEY = 'jmc.visualizationInfo';
const DEFAULT_PRESET = 'bars-and-waves:bars';

export function keptVisualization(): string {
    return localStorage.getItem(PRESET_KEY) ?? DEFAULT_PRESET;
}

export function keepVisualization(id: string) {
    localStorage.setItem(PRESET_KEY, id);
}

export function visualizationSongInfo(): VisualizationSongInfo {
    const kept = localStorage.getItem(INFO_KEY);

    return kept && MODES.includes(kept) ? (kept as VisualizationSongInfo) : 'edges';
}

export function setVisualizationSongInfo(next: VisualizationSongInfo) {
    localStorage.setItem(INFO_KEY, next);
}
