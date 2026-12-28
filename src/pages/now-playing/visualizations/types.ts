import { AudioFrame } from '../../../player/analyser';

export interface VisualizationView {
    ctx: CanvasRenderingContext2D;
    width: number;
    height: number;
    dpr: number;
}

export interface VisualizationInstance {
    draw(frame: AudioFrame, view: VisualizationView): void;
    reset?(): void;
}

export interface VisualizationPreset {
    id: string;
    name: string;
    group: string;
    create(): VisualizationInstance;
}

export interface VisualizationGroup {
    id: string;
    name: string;
    presets: VisualizationPreset[];
}
