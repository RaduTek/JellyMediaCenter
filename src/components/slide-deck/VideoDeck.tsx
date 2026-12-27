import { primaryImage } from '../../api/images';
import { getItem } from '../../api/library';
import { clock } from '../../lib/format';
import { useData } from '../../lib/useData';
import { playVideo, resumeSeconds } from '../../player/actions';
import { Lines } from './Lines';
import { Reading } from './Reading';
import { SlideDeck } from './SlideDeck';
import { favorite } from './favorite';
import { Command, Showing, Slide } from './types';
import { castOf, headingOf } from './video';
import { watched } from './watched';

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

    const cast = castOf(item);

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

    const actions = [watched(item, refresh), favorite(item, refresh)];
    const synopsis = item.Overview ?? 'No description is available.';
    const slides: Slide[] = [{ title: 'synopsis', content: <Reading text={synopsis} /> }];

    if (cast.length) {
        slides.push({ title: 'cast', content: <Lines lines={cast} /> });
    }

    slides.push({ title: 'actions', content: <Lines lines={actions} /> });

    return (
        <SlideDeck
            id={id}
            heading={headingOf(item)}
            picture={{ src: primaryImage(item), shape: item.Type === 'Movie' ? 'tall' : 'wide' }}
            commands={resume > 0 ? [playCommand, continueCommand] : [playCommand]}
            slides={slides}
            {...showing}
        />
    );
}
