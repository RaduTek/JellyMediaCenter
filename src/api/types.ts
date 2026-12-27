export interface Session {
    server: string;
    serverName: string;
    userId: string;
    userName: string;
    token: string;
    /** Has no server: src/api/demo answers instead. */
    demo?: boolean;
}

export interface MediaStream {
    Index: number;
    Type: 'Video' | 'Audio' | 'Subtitle' | string;
    DisplayTitle?: string;
    Language?: string;
    DeliveryMethod?: string;
    DeliveryUrl?: string;
}

export interface MediaSource {
    Id: string;
    Container?: string;
    SupportsDirectPlay: boolean;
    TranscodingUrl?: string;
    /** Where the file is, in the demo. */
    DirectUrl?: string;
    MediaStreams?: MediaStream[];
    DefaultAudioStreamIndex?: number;
    DefaultSubtitleStreamIndex?: number;
}

export interface Item {
    Id: string;
    Name: string;
    Type: string;
    MediaType?: string;
    CollectionType?: string;
    IsFolder?: boolean;
    Overview?: string;
    ProductionYear?: number;
    PremiereDate?: string;
    OfficialRating?: string;
    CommunityRating?: number;
    RunTimeTicks?: number;
    IndexNumber?: number;
    ParentIndexNumber?: number;
    ChildCount?: number;
    Genres?: string[];
    People?: { Name: string; Type: string; Role?: string }[];
    SeriesId?: string;
    SeriesName?: string;
    SeasonId?: string;
    AlbumId?: string;
    Album?: string;
    AlbumArtist?: string;
    AlbumPrimaryImageTag?: string;
    SeriesPrimaryImageTag?: string;
    ImageTags?: Record<string, string>;
    BackdropImageTags?: string[];
    ParentBackdropItemId?: string;
    ParentBackdropImageTags?: string[];
    UserData?: {
        PlaybackPositionTicks: number;
        PlayedPercentage?: number;
        UnplayedItemCount?: number;
        Played: boolean;
        IsFavorite: boolean;
    };
}

export interface ItemList {
    Items: Item[];
    TotalRecordCount: number;
}

export type Query = Record<string, string | number | boolean | undefined>;
