import { MediaSource } from '../../api/types';

/** What the details show, by the titles they have there. */
export type Tab = 'program information' | 'synopsis' | 'cast' | 'audio' | 'subtitles' | 'actions';

export const streamsOf = (source: MediaSource | null, type: 'Audio' | 'Subtitle') =>
    source?.MediaStreams?.filter((stream) => stream.Type === type) ?? [];
