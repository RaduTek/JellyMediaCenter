import { Item } from '../../api/types';
import { menuFor } from '../../components/context-menu/menuFor';
import { episodeCode } from '../../lib/format';
import { openItem } from '../../lib/openItem';

/** What tells results of the same name apart. */
function detailOf(item: Item) {
    const join = (...parts: (string | number | undefined)[]) => parts.filter(Boolean).join('  |  ');

    switch (item.Type) {
        case 'MusicArtist':
            return 'Artist';
        case 'MusicAlbum':
            return join('Album', item.AlbumArtist);
        case 'Audio':
            return join('Song', item.AlbumArtist);
        case 'Series':
            return join('Series', item.ProductionYear);
        case 'Episode':
            return join(item.SeriesName, episodeCode(item));
        default:
            return join(item.ProductionYear);
    }
}

interface Props {
    item: Item;
    /** The music library. */
    music?: string;
    onSelect: () => void;
}

export function Result({ item, music, onSelect }: Props) {
    const viewId = item.Type === 'MusicArtist' ? music : undefined;

    return (
        <div className="list-row result">
            <button
                className="btn wide"
                data-nav
                onClick={() => openItem(item, viewId)}
                onContextMenu={menuFor(item, { viewId })}
                onFocus={onSelect}
            >
                <span>{item.Name}</span>
                <span className="result-detail">{detailOf(item)}</span>
            </button>
        </div>
    );
}
