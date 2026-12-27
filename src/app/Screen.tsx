import { Help } from '../pages/help/Help';
import { ContinueScreen } from '../pages/library/ContinueScreen';
import { FolderScreen } from '../pages/library/FolderScreen';
import { LibraryScreen } from '../pages/library/LibraryScreen';
import { SeriesScreen } from '../pages/library/SeriesScreen';
import { YearScreen } from '../pages/library/YearScreen';
import { NowPlaying } from '../pages/now-playing/NowPlaying';
import { PhotoScreen } from '../pages/photo/PhotoScreen';
import { Queue } from '../pages/queue/Queue';
import { Search } from '../pages/search/Search';
import { Settings } from '../pages/settings/Settings';
import { Start } from '../pages/start/Start';

const partOf = (name?: string) => (name === 'pictures' || name === 'videos' ? name : undefined);

export function Screen({ route }: { route: string[] }) {
    const [name, a, b, c] = route;

    switch (name) {
        case 'library':
            return <LibraryScreen key={`${a}.${c ?? ''}`} id={a} pivot={b} filter={c} />;
        case 'pictures':
        case 'videos':
            return (
                <LibraryScreen
                    key={`${name}.${a}.${c ?? ''}`}
                    id={a}
                    part={name}
                    pivot={b}
                    filter={c}
                />
            );
        case 'folder':
            return <FolderScreen key={`${a}.${b ?? ''}`} id={a} part={partOf(b)} />;
        case 'series':
            return <SeriesScreen key={a} id={a} seasonId={b} />;
        case 'year':
            return <YearScreen key={a} id={a} year={b} />;
        case 'photo':
            return <PhotoScreen key={a} id={a} />;
        case 'search':
            return <Search key={a} kind={a} />;
        case 'continue':
            return <ContinueScreen key={a} kind={a} />;
        case 'settings':
            return <Settings key={`${a}.${b}`} part={a} detail={b} />;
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
