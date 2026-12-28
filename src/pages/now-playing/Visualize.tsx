import { useCallback, useEffect, useRef, useState } from 'react';
import { primaryImage } from '../../api/images';
import { Item } from '../../api/types';
import { Note } from '../../icons';
import { toggleFullscreen } from '../../lib/fullscreen';
import { sound } from '../../lib/sound';
import {
    keepVisualization,
    keptVisualization,
    visualizationSongInfo,
} from '../../lib/visualization';
import { acquireAnalyser } from '../../player/analyser';
import { player } from '../../player/Player';
import { usePlayer } from '../../player/usePlayer';
import { findPreset, stepPreset } from './visualizations/registry';
import { VisualizationInstance } from './visualizations/types';

const VIZ_INFO_MS = 4000;
const HINT_DELAY_MS = 2500;
const HINT_DURATION_MS = 3200;
const SONG_INFO_MS = 6000;
const SONG_END_WINDOW = 10;
const SWIPE_THRESHOLD = 48;
const HINT_TEXT = 'Use arrow keys to change visualizations.';

/**
 * Full-screen music visualization view, laid out after Audio.Visualize.xml and
 * Audio.SongInfoBar.xml.
 */
export function Visualize({ item }: { item: Item }) {
    const s = usePlayer();
    const [presetId, setPresetId] = useState(keptVisualization);
    const preset = findPreset(presetId);

    const [vizLabel, setVizLabel] = useState(`${preset.group}: ${preset.name}`);
    const [vizShown, setVizShown] = useState(true);
    const [songEdgeShown, setSongEdgeShown] = useState(true);
    const [manualInfo, setManualInfo] = useState(false);

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const instanceRef = useRef<VisualizationInstance | null>(null);
    const vizTimer = useRef(0);
    const hintTimer = useRef(0);
    const songTimer = useRef(0);
    const manualTimer = useRef(0);
    const swipeStart = useRef<{ x: number; y: number } | null>(null);

    const infoMode = visualizationSongInfo();

    const nearEnd =
        infoMode === 'edges' &&
        s.duration > SONG_END_WINDOW * 2 &&
        s.time >= s.duration - SONG_END_WINDOW;

    const songShown =
        manualInfo || infoMode === 'always' || (infoMode === 'edges' && (songEdgeShown || nearEnd));

    const showVizBanner = useCallback((text: string, withHint: boolean) => {
        clearTimeout(vizTimer.current);
        clearTimeout(hintTimer.current);
        setVizLabel(text);
        setVizShown(true);

        if (withHint) {
            hintTimer.current = window.setTimeout(() => {
                setVizLabel(HINT_TEXT);
                vizTimer.current = window.setTimeout(() => setVizShown(false), HINT_DURATION_MS);
            }, HINT_DELAY_MS);
        } else {
            vizTimer.current = window.setTimeout(() => setVizShown(false), VIZ_INFO_MS);
        }
    }, []);

    const step = useCallback(
        (delta: number) => {
            setPresetId((current) => {
                const next = stepPreset(current, delta);
                keepVisualization(next.id);
                showVizBanner(`${next.group}: ${next.name}`, false);

                return next.id;
            });

            void sound('move');
        },
        [showVizBanner],
    );

    // Show the active visualization name and hint once when entering the screen.
    useEffect(() => {
        const initial = findPreset(keptVisualization());
        showVizBanner(`${initial.group}: ${initial.name}`, true);

        return () => {
            clearTimeout(vizTimer.current);
            clearTimeout(hintTimer.current);
        };
    }, [showVizBanner]);

    // Show the song info bar at the beginning of each track when configured for edges.
    useEffect(() => {
        clearTimeout(songTimer.current);

        if (infoMode !== 'edges') {
            setSongEdgeShown(false);

            return;
        }

        setSongEdgeShown(true);
        songTimer.current = window.setTimeout(() => setSongEdgeShown(false), SONG_INFO_MS);

        return () => clearTimeout(songTimer.current);
    }, [item.Id, infoMode]);

    // Ctrl+D, right click, long press and the info button all dispatch contextmenu.
    useEffect(() => {
        const onMenu = () => {
            clearTimeout(manualTimer.current);

            if (manualInfo) {
                setManualInfo(false);
                setVizShown(false);
            } else {
                setManualInfo(true);
                showVizBanner(`${preset.group}: ${preset.name}`, false);
                manualTimer.current = window.setTimeout(() => setManualInfo(false), SONG_INFO_MS);
            }
        };

        window.addEventListener('contextmenu', onMenu);

        return () => {
            window.removeEventListener('contextmenu', onMenu);
            clearTimeout(manualTimer.current);
        };
    }, [manualInfo, preset.group, preset.name, showVizBanner]);

    // Keyboard controls for cycling presets and play/pause.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey) {
                return;
            }

            if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') {
                e.preventDefault();
                step(1);
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
                e.preventDefault();
                step(-1);
            } else if (e.key === ' ') {
                e.preventDefault();
                player.toggle();
            }
        };

        const onKeyUp = (e: KeyboardEvent) => {
            if (e.key === ' ') {
                e.preventDefault();
            }
        };

        window.addEventListener('keydown', onKey, true);
        window.addEventListener('keyup', onKeyUp, true);

        return () => {
            window.removeEventListener('keydown', onKey, true);
            window.removeEventListener('keyup', onKeyUp, true);
        };
    }, [step]);

    // Recreate the active preset renderer whenever the preset changes.
    useEffect(() => {
        instanceRef.current = preset.create();

        return () => {
            instanceRef.current = null;
        };
    }, [preset]);

    // Main canvas sizing and animation loop.
    useEffect(() => {
        const canvas = canvasRef.current;

        if (!canvas) {
            return;
        }

        const ctx = canvas.getContext('2d');

        if (!ctx) {
            return;
        }

        const analyser = acquireAnalyser();
        let dpr = Math.min(window.devicePixelRatio || 1, 2);
        let width = 1;
        let height = 1;

        const resize = () => {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            const rect = canvas.getBoundingClientRect();
            width = Math.max(1, Math.round(rect.width * dpr));
            height = Math.max(1, Math.round(rect.height * dpr));

            if (canvas.width !== width || canvas.height !== height) {
                canvas.width = width;
                canvas.height = height;
                instanceRef.current?.reset?.();
            }
        };

        const observer = new ResizeObserver(resize);
        observer.observe(canvas);
        resize();

        let raf = 0;
        let last = performance.now();

        const loop = (now: number) => {
            raf = requestAnimationFrame(loop);

            if (document.hidden) {
                last = now;

                return;
            }

            const dt = Math.min(0.1, Math.max(0.001, (now - last) / 1000));
            last = now;

            const frame = analyser.sample(dt);
            instanceRef.current?.draw(frame, { ctx, width, height, dpr });
        };

        raf = requestAnimationFrame(loop);

        return () => {
            cancelAnimationFrame(raf);
            observer.disconnect();
        };
    }, []);

    const onPointerDown = (e: React.PointerEvent) => {
        if (e.pointerType === 'touch') {
            swipeStart.current = { x: e.clientX, y: e.clientY };
        }
    };

    const onPointerUp = (e: React.PointerEvent) => {
        const start = swipeStart.current;
        swipeStart.current = null;

        if (!start || e.pointerType !== 'touch') {
            return;
        }

        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;

        if (Math.abs(dx) >= SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy) * 1.3) {
            step(dx < 0 ? 1 : -1);
        }
    };

    const art = primaryImage(item, 300);
    const artist = item.AlbumArtist;

    return (
        <div
            className="viz"
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onDoubleClick={toggleFullscreen}
        >
            <canvas className="viz-canvas" ref={canvasRef} />
            <div className="viz-chrome" aria-live="polite">
                <div className={vizShown ? 'viz-panel viz-info shown' : 'viz-panel viz-info'}>
                    <span>{vizLabel}</span>
                </div>
                <div className={songShown ? 'viz-panel viz-song shown' : 'viz-panel viz-song'}>
                    <div className="viz-cover">
                        {art ? (
                            <img src={art} alt="" draggable={false} />
                        ) : (
                            <Note className="viz-note" aria-hidden />
                        )}
                    </div>
                    <div className="viz-meta">
                        <div className="viz-line">{item.Name}</div>
                        {artist && <div className="viz-line">{artist}</div>}
                        {item.Album && <div className="viz-line viz-album">{item.Album}</div>}
                    </div>
                </div>
            </div>
        </div>
    );
}
