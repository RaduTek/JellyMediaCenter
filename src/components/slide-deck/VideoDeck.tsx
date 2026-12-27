import { primaryImage } from '../../api/images';
import { getItem, setPlayed } from '../../api/library';
import { airDate, clock, episodeCode, minutes } from '../../lib/format';
import { useData } from '../../lib/useData';
import { playVideo, resumeSeconds } from '../../player/actions';
import { Line, Lines } from './Lines';
import { Reading } from './Reading';
import { SlideDeck } from './SlideDeck';
import { favorite } from './favorite';
import { Command, Showing, Slide } from './types';

export function VideoDeck({ id, ...showing }: { id: string } & Showing) {
    const { data: item, error, refresh } = useData(`item.${id}`, () => getItem(id));

    if (!item) {
        return (
            <SlideDeck
                id={id}
                commands={[]}
                slides={[{ title: 'synopsis', content: null }]}
                error={error}
                {...showing}
            />
        );
    }

    const resume = resumeSeconds(item);
    const played = item.UserData?.Played;
    const episode = item.Type === 'Episode';

    const people = (type: string, section: string): Line[] =>
        (item.People ?? [])
            .filter((p) => p.Type === type)
            .map((p, i) => ({
                id: `${type}.${i}`,
                text: p.Name,
                end: p.Role,
                section: i ? undefined : section,
            }));

    const cast = [
        ...people('Actor', 'cast'),
        ...people('Director', 'director'),
        ...people('Writer', 'writer'),
    ];

    const about = episode
        ? [item.SeriesName, episodeCode(item)].filter(Boolean).join('   ')
        : (item.Genres?.slice(0, 3).join(', ') ?? '');

    const line = [
        episode ? airDate(item) : item.ProductionYear,
        item.OfficialRating,
        minutes(item),
        item.CommunityRating && `★ ${item.CommunityRating.toFixed(1)}`,
    ];

    const continueCommand: Command = {
        id: 'resume',
        label: 'resume',
        detail: clock(resume),
        icon: 'play',
        run: () => void playVideo(item),
    };

    const playCommand: Command = {
        id: 'play',
        label: resume > 0 ? 'play from beginning' : 'play',
        icon: resume > 0 ? 'restart' : 'play',
        run: () => void playVideo(item, true),
    };

    const actions: Line[] = [
        {
            id: 'played',
            text: played ? 'mark as unwatched' : 'mark as watched',
            run: () => void setPlayed(id, !played).then(refresh),
        },
        favorite(item, refresh),
    ];

    const synopsis = item.Overview ?? 'No description is available.';
    const slides: Slide[] = [{ title: 'synopsis', content: <Reading text={synopsis} /> }];

    if (cast.length) {
        slides.push({ title: 'cast', content: <Lines lines={cast} /> });
    }

    slides.push({ title: 'actions', content: <Lines lines={actions} /> });

    return (
        <SlideDeck
            id={id}
            heading={[item.Name, about, line.filter(Boolean).join('   ')]}
            picture={{ src: primaryImage(item), shape: item.Type === 'Movie' ? 'tall' : 'wide' }}
            commands={resume > 0 ? [continueCommand, playCommand] : [playCommand]}
            slides={slides}
            {...showing}
        />
    );
}
