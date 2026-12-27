import { useEffect, useState } from 'react';
import { getItems } from '../../api/library';
import { ItemList } from '../../api/types';
import { FadedTitle } from '../../components/faded-title/FadedTitle';
import { Gallery } from '../../components/gallery/Gallery';
import { memory } from '../../lib/memory';
import { openItem } from '../../lib/openItem';
import { useData } from '../../lib/useData';
import { Page } from './Page';

const SEARCH: Record<string, { title: string; types: string }> = {
    movies: { title: 'search: movies', types: 'Movie' },
    tv: { title: 'search: tv', types: 'Series,Episode' },
    music: { title: 'search: music', types: 'MusicAlbum,MusicArtist,Audio' },
    pictures: { title: 'search: pictures', types: 'Photo,PhotoAlbum,Video' },
    all: { title: 'search', types: 'Movie,Series,Episode,MusicAlbum,MusicArtist,Video' },
};

const lastTerms: Record<string, string> = {};

export function SearchScreen({ kind = 'all' }: { kind?: string }) {
    const { title, types } = SEARCH[kind] ?? SEARCH.all;
    const [text, setText] = useState(lastTerms[kind] ?? '');
    const [term, setTerm] = useState(text);
    const [returning] = useState(() => text !== '');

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

    const header = (
        <>
            <FadedTitle>{title}</FadedTitle>
            <input
                className="lib-input"
                data-nav
                data-autofocus
                autoFocus={!returning}
                value={text}
                onChange={(e) => setText(e.target.value)}
                aria-label="Search"
            />
        </>
    );

    return (
        <Page header={header}>
            {error && <p className="notice">{error}</p>}
            {term && data?.Items.length === 0 && (
                <p className="notice">Nothing matches “{term}”.</p>
            )}
            {!!data?.Items.length && (
                <Gallery
                    key={term}
                    memoryKey={`search.${kind}`}
                    items={data.Items}
                    autoFocus={returning && term === text.trim()}
                    onOpen={(i) => openItem(i)}
                />
            )}
        </Page>
    );
}
