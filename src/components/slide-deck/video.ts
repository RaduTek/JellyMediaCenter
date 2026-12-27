import { Item } from '../../api/types';
import { airDate, episodeCode, minutes } from '../../lib/format';
import { Line } from './Lines';

/** Name, what it belongs to, and the facts about a film or an episode. */
export function headingOf(item: Item): [string, string, string] {
    const episode = item.Type === 'Episode';

    const about = episode
        ? [item.SeriesName, episodeCode(item)].filter(Boolean).join('   ')
        : (item.Genres?.slice(0, 3).join(', ') ?? '');

    const line = [
        episode ? airDate(item) : item.ProductionYear,
        item.OfficialRating,
        minutes(item),
        item.CommunityRating && `★ ${item.CommunityRating.toFixed(1)}`,
    ];

    return [item.Name, about, line.filter(Boolean).join('   ')];
}

/** Everyone who took part, under a heading for each profession. */
export function castOf(item: Item): Line[] {
    const people = (type: string, section: string): Line[] =>
        (item.People ?? [])
            .filter((p) => p.Type === type)
            .map((p, i) => ({
                id: `${type}.${i}`,
                text: p.Name,
                end: p.Role,
                section: i ? undefined : section,
            }));

    return [
        ...people('Actor', 'cast'),
        ...people('Director', 'director'),
        ...people('Writer', 'writer'),
    ];
}
