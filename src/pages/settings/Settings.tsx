import { Sections } from '../../components/sections/Sections';
import { PARTS } from './parts';

export function Settings({ part, detail }: { part?: string; detail?: string }) {
    return (
        <Sections page="settings" title="settings" sections={PARTS} open={part} detail={detail} />
    );
}
