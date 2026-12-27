import { useEffect, useState } from 'react';
import { getItems } from '../../api/library';
import { ItemList } from '../../api/types';
import { ListPage } from '../../components/list-page/ListPage';
import { memory } from '../../lib/memory';
import { cameBack } from '../../lib/router';
import { sound } from '../../lib/sound';
import { useData } from '../../lib/useData';
import { Results } from './Results';

const SEARCH: Record<string, { title: string; types: string }> = {
    movies: { title: 'search: movies', types: 'Movie' },
    tv: { title: 'search: shows', types: 'Series,Episode' },
    music: { title: 'search: music', types: 'MusicAlbum,MusicArtist,Audio' },
    pictures: { title: 'search: pictures', types: 'Photo,PhotoAlbum' },
    videos: { title: 'search: videos', types: 'Video' },
    all: { title: 'search', types: 'Movie,Series,Episode,MusicAlbum,MusicArtist,Video' },
};

const lastTerms: Record<string, string> = {};

/** A text box, and what it finds beside it, laid out like the list of songs that are playing. */
export function Search({ kind = 'all' }: { kind?: string }) {
    const { title, types } = SEARCH[kind] ?? SEARCH.all;
    const [text, setText] = useState(lastTerms[kind] ?? '');
    const [term, setTerm] = useState(text);
    const [returning] = useState(() => cameBack() && text !== '');

    useEffect(() => {
        const t = setTimeout(() => setTerm(text.trim()), 300);

        return () => clearTimeout(t);
    }, [text]);

    useEffect(() => {
        if (term !== (lastTerms[kind] ?? '')) {
            memory.delete(`search.${kind}`);
        }

        lastTerms[kind] = term;
    }, [term, kind]);

    const load = async (): Promise<ItemList> => {
        if (!term) {
            return { Items: [], TotalRecordCount: 0 };
        }

        return getItems({
            searchTerm: term,
            recursive: true,
            limit: 60,
            includeItemTypes: types,
        });
    };

    const { data, error } = useData(`search.${kind}.${term}`, load);

    const items = data?.Items ?? [];

    /** Down, Enter, or Right at the end of the text lead to the results. */
    const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        const { selectionStart, value } = e.currentTarget;
        const atEnd = e.key === 'ArrowRight' && selectionStart === value.length;
        const first = document.querySelector<HTMLElement>('.result [data-nav]');

        if (first && (atEnd || e.key === 'ArrowDown' || e.key === 'Enter')) {
            e.preventDefault();
            first.focus({ preventScroll: true });
            first.scrollIntoView({ block: 'nearest' });
            void sound('move');
        }
    };

    const box = (
        <input
            className="edit-box search-box"
            data-nav
            data-autofocus
            autoFocus={!returning}
            autoComplete="off"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            aria-label="Search"
        />
    );

    const message = error ?? (term && data && !items.length ? `Nothing matches “${term}”.` : '');

    return (
        <ListPage title={title} commands={box}>
            {message && (
                <p className="search-message" role="status">
                    {message}
                </p>
            )}
            {!!items.length && (
                <Results
                    key={term}
                    items={items}
                    slot={`search.${kind}`}
                    returning={returning && term === text.trim()}
                />
            )}
        </ListPage>
    );
}
