import { getNextUp, getResume } from '../../api/library';
import { ItemList } from '../../api/types';
import { playVideo } from '../../player/actions';
import { Contents } from './Contents';
import { Page } from './Page';

/** Half-watched items, followed for TV by the next episode of each series. */
export function ContinueScreen({ kind }: { kind: string }) {
    const tv = kind === 'tv';

    const load = async (): Promise<ItemList> => {
        const [resume, next] = await Promise.all([getResume(), tv ? getNextUp() : null]);
        const mine = resume.Items.filter((i) => (i.Type === 'Episode') === tv);
        const seen = new Set(mine.map((i) => i.Id));
        const rest = next?.Items.filter((i) => !seen.has(i.Id)) ?? [];
        const Items = [...mine, ...rest];

        return { Items, TotalRecordCount: Items.length };
    };

    return (
        <Page title="continue watching">
            <Contents
                cacheKey={`continue.${kind}`}
                load={load}
                viewId=""
                onOpen={(i) => void playVideo(i)}
            />
        </Page>
    );
}
