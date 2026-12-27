/** Tell Jellyfin what this browser can decode, so it only transcodes when it has to. */
export function deviceProfile() {
    const v = document.createElement('video');
    const mse = (t: string) => typeof MediaSource !== 'undefined' && MediaSource.isTypeSupported(t);
    const plays = (t: string) => v.canPlayType(t) !== '';

    const pick = (test: (t: string) => boolean, table: [string, string][]) =>
        table.filter(([, t]) => test(t)).map(([name]) => name);

    const videoCodecs: [string, string][] = [
        ['h264', 'video/mp4; codecs="avc1.640029"'],
        ['hevc', 'video/mp4; codecs="hvc1.1.6.L120.90"'],
        ['av1', 'video/mp4; codecs="av01.0.08M.08"'],
    ];

    const audioCodecs: [string, string][] = [
        ['aac', 'audio/mp4; codecs="mp4a.40.2"'],
        ['mp3', 'audio/mp4; codecs="mp3"'],
        ['ac3', 'audio/mp4; codecs="ac-3"'],
        ['eac3', 'audio/mp4; codecs="ec-3"'],
        ['opus', 'audio/mp4; codecs="opus"'],
        ['flac', 'audio/mp4; codecs="flac"'],
    ];

    const audioFiles = pick(plays, [
        ['mp3', 'audio/mpeg'],
        ['aac', 'audio/aac'],
        ['m4a', 'audio/mp4; codecs="mp4a.40.2"'],
        ['flac', 'audio/flac'],
        ['ogg', 'audio/ogg; codecs="vorbis"'],
        ['opus', 'audio/ogg; codecs="opus"'],
        ['wav', 'audio/wav'],
    ]);

    // Safari can play HLS without MSE; everything else goes through hls.js.
    const hls = typeof MediaSource !== 'undefined' ? mse : plays;
    const h264First = (l: string[]) => (l.includes('h264') ? l : ['h264', ...l]);
    const aacFirst = (l: string[]) => (l.includes('aac') ? l : ['aac', ...l]);

    return {
        MaxStreamingBitrate: 120_000_000,
        MaxStaticBitrate: 120_000_000,
        MusicStreamingTranscodingBitrate: 320_000,
        DirectPlayProfiles: [
            {
                Type: 'Video',
                Container: 'mp4,m4v',
                VideoCodec: pick(plays, videoCodecs).join(','),
                AudioCodec: pick(plays, audioCodecs).join(','),
            },
            {
                Type: 'Video',
                Container: 'webm',
                VideoCodec: 'vp8,vp9,av1',
                AudioCodec: 'vorbis,opus',
            },
            ...audioFiles.map((Container) => ({ Type: 'Audio', Container })),
        ],
        TranscodingProfiles: [
            {
                Type: 'Video',
                Context: 'Streaming',
                Protocol: 'hls',
                Container: 'mp4',
                VideoCodec: h264First(pick(hls, videoCodecs)).join(','),
                AudioCodec: aacFirst(pick(hls, audioCodecs)).join(','),
                MaxAudioChannels: '6',
                MinSegments: 1,
                BreakOnNonKeyFrames: true,
            },
            {
                Type: 'Audio',
                Context: 'Streaming',
                Protocol: 'hls',
                Container: 'mp4',
                AudioCodec: 'aac',
                MaxAudioChannels: '2',
                MinSegments: 1,
                BreakOnNonKeyFrames: true,
            },
        ],
        CodecProfiles: [
            {
                Type: 'Video',
                Codec: 'h264',
                Conditions: [
                    {
                        Condition: 'EqualsAny',
                        Property: 'VideoProfile',
                        Value: 'high|main|baseline|constrained baseline',
                        IsRequired: false,
                    },
                    {
                        Condition: 'LessThanEqual',
                        Property: 'VideoBitDepth',
                        Value: '8',
                        IsRequired: false,
                    },
                    {
                        Condition: 'LessThanEqual',
                        Property: 'VideoLevel',
                        Value: '52',
                        IsRequired: false,
                    },
                ],
            },
        ],
        // Text subtitles come as WebVTT; picture subtitles are burned in by the server.
        SubtitleProfiles: [{ Format: 'vtt', Method: 'External' }],
    };
}
