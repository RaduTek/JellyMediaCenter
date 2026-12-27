import type Hls from 'hls.js';
import { api } from '../api/client';
import { TICKS } from '../api/constants';
import { NOT_PLAYABLE } from '../api/demo/notPlayable';
import { mediaUrl } from '../api/images';
import { getSession } from '../api/session';
import { Item, MediaSource, MediaStream } from '../api/types';
import { clamp } from '../lib/math';
import { sound } from '../lib/sound';
import { subtitlesEnabled } from '../lib/subtitles';
import { deviceProfile } from './deviceProfile';
import { shuffled } from './shuffled';
import { builtInVolume, keepVolume, keptVolume, levelOf, LOUDEST } from './volume';

/** What is done to playback besides pausing it: skipping, in time or in the queue, and adding. */
export type Act = 'rewind' | 'forward' | 'previous' | 'next' | 'add';

export interface PlayerState {
    queue: Item[];
    index: number;
    item: Item | null;
    source: MediaSource | null;
    audio?: number;
    subtitle: number;
    /** Active cues of the current external text track, rendered on their own layer. */
    cues: VTTCue[];
    loading: boolean;
    paused: boolean;
    /** All the music was played. The queue stays, and playing goes on with what is added to it. */
    ended: boolean;
    time: number;
    /** End of the buffered range around the current position, in seconds. */
    buffered: number;
    /** Where a controller moves the position to, before playback follows. */
    scrub: number | null;
    duration: number;
    volume: number;
    muted: boolean;
    /** Counts how often the volume was asked to change, also when it could not. */
    volumeActs: number;
    /** Both only apply to music. */
    shuffle: boolean;
    repeat: boolean;
    error: string | null;
    /** The last of these that was asked for, and how many there have been. */
    act: Act | null;
    acts: number;
    /** Bumped when watched state changed on the server, so screens refetch. */
    dataVersion: number;
}

interface PlaybackInfo {
    PlaySessionId: string;
    ErrorCode?: string;
    MediaSources: MediaSource[];
}

interface LoadOptions {
    audio?: number;
    subtitle?: number;
    mediaSourceId?: string;
    forceTranscode?: boolean;
}

const NOT_DELIVERED = 'Playback failed. The server could not deliver this file.';

const isMusic = (i: Item | null | undefined) => i?.MediaType === 'Audio';

/**
 * One media element for the whole app. It lives outside React so playback carries on
 * while you browse, which is what makes the corner preview possible.
 */
class Player {
    readonly el = document.createElement('video');
    state: PlayerState = {
        queue: [],
        index: 0,
        item: null,
        source: null,
        subtitle: -1,
        cues: [],
        loading: false,
        paused: true,
        ended: false,
        time: 0,
        buffered: 0,
        scrub: null,
        duration: 0,
        volume: keptVolume(),
        muted: false,
        volumeActs: 0,
        shuffle: false,
        repeat: false,
        error: null,
        act: null,
        acts: 0,
        dataVersion: 0,
    };

    /** The queue as it was put together, to return to when shuffle is turned off. */
    private order: Item[] = [];
    private listeners = new Set<() => void>();
    private hls: Hls | null = null;
    private loadId = 0;
    private playSessionId = '';
    private direct = false;
    private reporting = false;
    private lastReport = 0;

    constructor() {
        const el = this.el;
        el.crossOrigin = 'anonymous';
        el.playsInline = true;
        el.volume = this.state.volume;

        const syncBuffered = () => {
            const buffered = this.bufferedEnd();

            if (buffered !== this.state.buffered) {
                this.set({ buffered });
            }
        };

        el.addEventListener('timeupdate', () => {
            this.set({ time: el.currentTime, buffered: this.bufferedEnd() });

            if (Date.now() - this.lastReport > 10_000) {
                this.report('/Progress');
            }
        });

        el.addEventListener('progress', syncBuffered);

        el.addEventListener('durationchange', () => {
            if (Number.isFinite(el.duration)) {
                this.set({ duration: el.duration });
            }
        });

        el.addEventListener('playing', () => this.set({ loading: false, paused: false }));
        el.addEventListener('waiting', () => this.set({ loading: true }));

        el.addEventListener('canplay', () =>
            this.set({ loading: false, buffered: this.bufferedEnd() }),
        );

        el.addEventListener('pause', () => {
            this.set({ paused: true });

            if (!el.ended) {
                this.report('/Progress');
            }
        });

        el.addEventListener('play', () => {
            this.set({ paused: false });
            this.report('/Progress');
        });

        el.addEventListener('seeked', () => {
            syncBuffered();
            this.report('/Progress');
        });

        builtInVolume.subscribe(() => {
            el.muted = false;
            el.volume = keptVolume();
        });

        el.addEventListener('volumechange', () => {
            keepVolume(el.volume);
            this.set({ volume: el.volume, muted: el.muted });
        });

        el.addEventListener('ended', () => {
            if (this.hasNext()) {
                void this.advance();
            } else if (isMusic(this.state.item)) {
                this.finish();
            } else {
                void this.stop();
            }
        });

        el.addEventListener('error', () => {
            if (!el.getAttribute('src') || this.hls) {
                return;
            }

            this.failed();
        });

        window.addEventListener('pagehide', () => this.report('/Stopped'));
    }

    subscribe = (l: () => void) => {
        this.listeners.add(l);

        return () => void this.listeners.delete(l);
    };

    snapshot = () => this.state;

    private set(p: Partial<PlayerState>) {
        this.state = { ...this.state, ...p };
        this.listeners.forEach((l) => l());
    }

    play(queue: Item[], index = 0, startSeconds = 0) {
        const item = queue[index];

        if (!item) {
            return;
        }

        this.order = queue;

        if (this.state.shuffle && isMusic(item)) {
            queue = this.mix(queue, index);
            index = 0;
        }

        this.set({ queue, index });

        return this.load(item, startSeconds);
    }

    /** The current item first, then everything else in random order. */
    private mix = (queue: Item[], index: number) => [
        queue[index],
        ...shuffled(queue.filter((_, i) => i !== index)),
    ];

    toggleShuffle() {
        const { shuffle, item, queue, index, ended } = this.state;
        this.set({ shuffle: !shuffle });

        if (!item || !isMusic(item)) {
            return;
        }

        if (shuffle) {
            const place = Math.max(0, this.order.indexOf(item));
            this.set({ queue: this.order, index: place });
        } else if (ended) {
            // All of it is still to come, so nothing may be left behind the current song.
            const [current, ...others] = this.mix(queue, index);
            this.set({ queue: [...others, current], index: others.length });
        } else {
            this.set({ queue: this.mix(queue, index), index: 0 });
        }
    }

    toggleRepeat() {
        this.set({ repeat: !this.state.repeat });
    }

    /**
     * Adds to what is playing, at the end or right after the current item. When all of it was
     * played it goes to the end, and playing goes on from there.
     */
    enqueue(items: Item[], next = false) {
        const { item, queue, index, ended } = this.state;
        const follows = next && !ended;

        if (!items.length) {
            return;
        }

        if (!item) {
            void this.play(items);
            this.tell('add');

            return;
        }

        const at = follows ? index + 1 : queue.length;
        const place = follows ? this.order.indexOf(item) + 1 : this.order.length;
        this.order = [...this.order.slice(0, place), ...items, ...this.order.slice(place)];
        this.set({ queue: [...queue.slice(0, at), ...items, ...queue.slice(at)] });

        if (ended) {
            void this.jump(at);
        }

        this.tell('add');
    }

    /** Puts one song somewhere else in the queue, without disturbing what is playing. */
    move(from: number, to: number) {
        const { index } = this.state;
        const queue = [...this.state.queue];
        const [item] = queue.splice(from, 1);

        if (!item || to < 0 || to > queue.length) {
            return;
        }

        queue.splice(to, 0, item);
        this.rearrange(queue);

        if (from === index) {
            this.set({ queue, index: to });

            return;
        }

        // What is playing gives way when something passes it.
        const before = from < index ? 1 : 0;
        const after = to <= index - before ? 1 : 0;
        this.set({ queue, index: index - before + after });
    }

    /** Takes one song out. If it was playing, the one after it follows. */
    remove(at: number) {
        const { index, ended } = this.state;
        const item = this.state.queue[at];
        const queue = this.state.queue.filter((_, i) => i !== at);

        if (!item) {
            return;
        }

        if (!queue.length) {
            return void this.stop();
        }

        const place = this.order.indexOf(item);
        this.order = this.order.filter((_, i) => i !== place);
        this.rearrange(queue);

        if (ended && at === index) {
            this.set({ queue });
            this.rest(Math.max(0, index - 1));

            return;
        }

        this.set({ queue, index: at < index ? index - 1 : index });

        if (at === index) {
            void this.jump(index % queue.length);
        }
    }

    /** While shuffled, the order to return to stays as it was. */
    private rearrange(queue: Item[]) {
        if (!this.state.shuffle) {
            this.order = queue;
        }
    }

    private async load(item: Item, start: number, o: LoadOptions = {}) {
        const stopped = this.report('/Stopped');
        this.teardown();
        const id = ++this.loadId;

        this.set({
            item,
            source: null,
            error: null,
            loading: true,
            ended: false,
            time: start,
            buffered: 0,
            scrub: null,
            duration: (item.RunTimeTicks ?? 0) / TICKS,
            audio: o.audio,
            subtitle: o.subtitle ?? -1,
        });

        try {
            await stopped;

            const requestedSubtitle = o.subtitle ?? (subtitlesEnabled.get() ? undefined : -1);

            const info = await api<PlaybackInfo>(`/Items/${item.Id}/PlaybackInfo`, {
                method: 'POST',
                query: { userId: getSession()!.userId },
                body: {
                    DeviceProfile: deviceProfile(),
                    MediaSourceId: o.mediaSourceId,
                    AudioStreamIndex: o.audio,
                    SubtitleStreamIndex: requestedSubtitle,
                    EnableDirectPlay: !o.forceTranscode,
                    AutoOpenLiveStream: true,
                },
            });

            if (id !== this.loadId) {
                return;
            }

            const source = info.MediaSources?.[0];

            if (info.ErrorCode || !source) {
                throw new Error('The server has no playable version of this item.');
            }

            this.playSessionId = info.PlaySessionId;
            this.direct = source.SupportsDirectPlay && !o.forceTranscode;
            const audio = o.audio ?? source.DefaultAudioStreamIndex;
            const firstSubtitle = source.MediaStreams?.find((s) => s.Type === 'Subtitle')?.Index;

            const preferred = subtitlesEnabled.get()
                ? (source.DefaultSubtitleStreamIndex ?? firstSubtitle ?? -1)
                : -1;

            const subtitle = o.subtitle ?? preferred;
            this.set({ source, audio, subtitle });

            if (this.direct) {
                const kind = item.MediaType === 'Audio' ? 'Audio' : 'Videos';

                const path = source.DirectUrl ?? `/${kind}/${item.Id}/stream`;

                this.el.src = mediaUrl(path, {
                    static: 'true',
                    mediaSourceId: source.Id,
                });

                if (start) {
                    this.el.currentTime = start;
                }
            } else if (source.TranscodingUrl) {
                await this.attachHls(mediaUrl(source.TranscodingUrl), start, id);

                if (id !== this.loadId) {
                    return;
                }
            } else {
                throw new Error(
                    'This browser cannot play the file and the server is not allowed ' +
                        'to convert it.',
                );
            }

            this.showTextTrack(this.stream(subtitle));
            this.reporting = true;
            void this.report('');

            await this.el.play().catch((e: DOMException) => {
                // Autoplay was refused: leave it paused, the play button still works.
                if (e.name === 'NotAllowedError') {
                    this.set({ paused: true, loading: false });
                }
            });
        } catch (e) {
            if (id !== this.loadId) {
                return;
            }

            this.set({ loading: false, error: e instanceof Error ? e.message : String(e) });
            void sound('error');
        }
    }

    private async attachHls(url: string, start: number, id: number) {
        const { default: HlsLib } = await import('hls.js');

        if (id !== this.loadId) {
            return;
        }

        if (!HlsLib.isSupported()) {
            this.el.src = url;

            if (start) {
                this.el.currentTime = start;
            }

            return;
        }

        // The first segment only arrives once ffmpeg has produced it, so be patient.
        const hls = new HlsLib({
            startPosition: start || -1,
            // Where there are several sizes, as in the demo, it does not begin with the smallest.
            abrEwmaDefaultEstimate: 12_000_000,
            fragLoadPolicy: {
                default: {
                    maxTimeToFirstByteMs: 60_000,
                    maxLoadTimeMs: 120_000,
                    timeoutRetry: { maxNumRetry: 2, retryDelayMs: 0, maxRetryDelayMs: 0 },
                    errorRetry: { maxNumRetry: 5, retryDelayMs: 1000, maxRetryDelayMs: 8000 },
                },
            },
        });

        let recovered = false;

        hls.on(HlsLib.Events.ERROR, (_e, data) => {
            if (!data.fatal) {
                return;
            }

            if (data.type === HlsLib.ErrorTypes.MEDIA_ERROR && !recovered) {
                recovered = true;
                hls.recoverMediaError();
            } else {
                this.failed();
            }
        });

        hls.loadSource(url);
        hls.attachMedia(this.el);
        this.hls = hls;
    }

    private failed() {
        const { item, time, audio, subtitle, source } = this.state;

        if (item && this.direct) {
            // The browser overestimated itself; let the server convert instead.
            void this.load(item, time, {
                audio,
                subtitle,
                mediaSourceId: source?.Id,
                forceTranscode: true,
            });

            return;
        }

        void this.report('/Stopped');
        this.teardown();

        this.set({
            loading: false,
            paused: true,
            error: getSession()?.demo ? NOT_PLAYABLE : NOT_DELIVERED,
        });

        void sound('error');
    }

    private bufferedEnd(): number {
        const { buffered, currentTime } = this.el;

        for (let i = 0; i < buffered.length; i++) {
            if (buffered.start(i) <= currentTime + 0.5 && buffered.end(i) >= currentTime) {
                return buffered.end(i);
            }
        }

        return 0;
    }

    private teardown() {
        this.hls?.destroy();
        this.hls = null;
        this.showTextTrack(undefined);
        this.el.pause();
        this.el.removeAttribute('src');
        this.el.load();
    }

    private stream = (index?: number): MediaStream | undefined =>
        this.state.source?.MediaStreams?.find((s) => s.Index === index);

    private showTextTrack(s: MediaStream | undefined) {
        this.el.querySelectorAll('track').forEach((t) => t.remove());

        if (this.state.cues.length > 0) {
            this.set({ cues: [] });
        }

        if (s?.DeliveryMethod !== 'External' || !s.DeliveryUrl) {
            return;
        }

        const track = document.createElement('track');
        track.kind = 'subtitles';
        track.label = s.DisplayTitle ?? 'Subtitles';
        track.src = mediaUrl(s.DeliveryUrl);

        const read = () => {
            const active = Array.from(track.track.activeCues ?? []) as VTTCue[];

            this.set({ cues: active });
        };

        track.addEventListener('load', read);
        this.el.append(track);
        track.track.mode = 'hidden';
        track.track.addEventListener('cuechange', read);
    }

    setSubtitle(index: number) {
        const burned = (i: number) => i >= 0 && this.stream(i)?.DeliveryMethod !== 'External';
        const { item, audio, subtitle, source } = this.state;

        if (!item || index === subtitle) {
            return;
        }

        if (burned(index) || burned(subtitle)) {
            void this.load(item, this.el.currentTime, {
                audio,
                subtitle: index,
                mediaSourceId: source?.Id,
            });
        } else {
            this.set({ subtitle: index });
            this.showTextTrack(this.stream(index));
            void this.report('/Progress');
        }
    }

    setAudio(index: number) {
        const { item, subtitle, source, audio } = this.state;

        if (!item || index === audio) {
            return;
        }

        // Browsers cannot switch tracks inside a file, so the server has to remux it.
        void this.load(item, this.el.currentTime, {
            audio: index,
            subtitle,
            mediaSourceId: source?.Id,
            forceTranscode: index !== source?.DefaultAudioStreamIndex,
        });
    }

    toggle() {
        if (!this.state.item) {
            return;
        }

        if (this.state.ended) {
            // With nothing after the current song, that is the first one again.
            void this.advance();

            return;
        }

        if (this.el.paused) {
            void this.el.play().catch(() => {});
        } else {
            this.el.pause();
        }
    }

    seek(seconds: number) {
        const { item, ended } = this.state;

        if (item && ended) {
            void this.load(item, seconds);

            return;
        }

        if (!this.state.source) {
            return;
        }

        const t = Math.max(0, Math.min(seconds, (this.state.duration || Infinity) - 1));
        this.el.currentTime = t;
        this.set({ time: t });
    }

    /** Moves the position by some seconds, while playback stays where it is. */
    scrub(by: number) {
        const { source, ended, duration, scrub } = this.state;

        if ((source || ended) && duration) {
            const from = scrub ?? this.el.currentTime;
            this.set({ scrub: clamp(from + by, 0, Math.max(0, duration - 1)) });
        }
    }

    /** Playback follows to where the position was moved. */
    endScrub() {
        const { scrub } = this.state;

        if (scrub !== null) {
            this.seek(scrub);
            this.set({ scrub: null });
        }
    }

    skip = (delta: number) => {
        if (this.state.source) {
            this.tell(delta < 0 ? 'rewind' : 'forward');
            this.seek(this.el.currentTime + delta);
        }
    };

    private tell(act: Act) {
        this.set({ act, acts: this.state.acts + 1 });
    }

    hasNext = () =>
        this.state.index < this.state.queue.length - 1 ||
        (this.state.repeat && isMusic(this.state.item));

    /** Plays another song of the queue. */
    async jump(index: number) {
        this.set({ index });
        await this.load(this.state.queue[index], 0);
    }

    /** On to the next one, also by itself when something ends. */
    private advance = () => this.jump((this.state.index + 1) % this.state.queue.length);

    async next() {
        if (this.hasNext()) {
            this.tell('next');
            await this.advance();
        }
    }

    async prev() {
        const { index, item } = this.state;

        if (!item) {
            return;
        }

        if (this.el.currentTime > 5 || index === 0) {
            this.tell('previous');
            this.seek(0);
        } else {
            await this.previous();
        }
    }

    /** Always to the one before, however much of this one has been played. */
    async previous() {
        const { index } = this.state;

        if (index > 0) {
            this.tell('previous');
            await this.jump(index - 1);
        }
    }

    /** Louder or quieter by steps on the original's scale. Tells whether there was room for it. */
    changeVolume(steps: number) {
        if (!builtInVolume.get()) {
            return false;
        }

        const before = levelOf(this.el.volume);
        const level = clamp(before + steps, 0, LOUDEST);
        this.el.muted = false;
        this.el.volume = level / LOUDEST;
        this.set({ volumeActs: this.state.volumeActs + 1 });

        return level !== before;
    }

    toggleMute() {
        if (!builtInVolume.get()) {
            return;
        }

        this.el.muted = !this.el.muted;
        this.set({ volumeActs: this.state.volumeActs + 1 });
    }

    /** Something about an item was changed on the server. */
    changed() {
        this.set({ dataVersion: this.state.dataVersion + 1 });
    }

    /** The end of the music: everything stays in place, but nothing is loaded any more. */
    private finish() {
        this.loadId++;
        void this.report('/Stopped');
        this.teardown();
        this.rest(this.state.index);
    }

    /** Stopped at the start of a song of the queue. */
    private rest(index: number) {
        const item = this.state.queue[index];

        this.set({
            index,
            item,
            source: null,
            loading: false,
            paused: true,
            ended: true,
            time: 0,
            scrub: null,
            duration: (item.RunTimeTicks ?? 0) / TICKS,
        });
    }

    async stop() {
        this.loadId++;
        const stopped = this.report('/Stopped');
        this.teardown();

        this.set({
            item: null,
            source: null,
            queue: [],
            index: 0,
            loading: false,
            paused: true,
            ended: false,
            time: 0,
            scrub: null,
            duration: 0,
            error: null,
        });

        await stopped;
    }

    private async report(event: '' | '/Progress' | '/Stopped') {
        const { item, source, audio, subtitle } = this.state;

        if (!this.reporting || !item || !source || !getSession()) {
            return;
        }

        this.lastReport = Date.now();

        if (event === '/Stopped') {
            this.reporting = false;
        }

        try {
            await api(`/Sessions/Playing${event}`, {
                method: 'POST',
                keepalive: true,
                body: {
                    ItemId: item.Id,
                    MediaSourceId: source.Id,
                    PlaySessionId: this.playSessionId,
                    PositionTicks: Math.round((this.el.currentTime || this.state.time) * TICKS),
                    IsPaused: this.el.paused,
                    IsMuted: this.el.muted,
                    VolumeLevel: Math.round(this.el.volume * 100),
                    CanSeek: true,
                    PlayMethod: this.direct ? 'DirectPlay' : 'Transcode',
                    AudioStreamIndex: audio,
                    SubtitleStreamIndex: subtitle,
                },
            });
        } catch {
            // Losing a progress report must never interrupt playback.
        }

        if (event === '/Stopped') {
            this.changed();
        }
    }
}

export const player = new Player();
