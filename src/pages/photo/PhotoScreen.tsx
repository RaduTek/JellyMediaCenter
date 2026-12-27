import { primaryImage } from '../../api/images';
import { getItem } from '../../api/library';
import { back } from '../../lib/router';
import { useData } from '../../lib/useData';

export function PhotoScreen({ id }: { id: string }) {
    const { data: item } = useData(`item.${id}`, () => getItem(id));
    const image = item && primaryImage(item, 2160);

    return (
        <main className="screen photo" data-tap onClick={back}>
            {image && <img src={image} alt={item.Name} />}
        </main>
    );
}
