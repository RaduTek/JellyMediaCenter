import { Help } from '../pages/help/Help';
import { ContinueScreen } from '../pages/library/ContinueScreen';
import { FolderScreen } from '../pages/library/FolderScreen';
import { LibraryScreen } from '../pages/library/LibraryScreen';
import { SearchScreen } from '../pages/library/SearchScreen';
import { NowPlaying } from '../pages/now-playing/NowPlaying';
import { PhotoScreen } from '../pages/photo/PhotoScreen';
import { Queue } from '../pages/queue/Queue';
import { SeriesScreen } from '../pages/series/SeriesScreen';
import { Settings } from '../pages/settings/Settings';
import { Start } from '../pages/start/Start';

export function Screen({ route }: { route: string[] }) {
    const [name, a, b, c] = route;

    switch (name) {
        case 'library':
            return <LibraryScreen key={a} id={a} pivot={b} filter={c} />;
        case 'folder':
            return <FolderScreen key={a} id={a} />;
        case 'series':
            return <SeriesScreen key={a} id={a} seasonId={b} />;
        case 'photo':
            return <PhotoScreen key={a} id={a} />;
        case 'search':
            return <SearchScreen key={a} kind={a} />;
        case 'continue':
            return <ContinueScreen key={a} kind={a} />;
        case 'settings':
            return <Settings key={a} part={a} />;
        case 'help':
            return <Help key={a} topic={a} />;
        case 'queue':
            return <Queue part={a} />;
        case 'playing':
            return <NowPlaying />;
        default:
            return <Start />;
    }
}
