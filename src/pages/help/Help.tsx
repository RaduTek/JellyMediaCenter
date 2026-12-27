import { Sections } from '../../components/sections/Sections';
import { TOPICS } from './topics';

/** Can be opened without being signed in, too. */
export function Help({ topic }: { topic?: string }) {
    return <Sections page="help" title="help" sections={TOPICS} open={topic} />;
}
