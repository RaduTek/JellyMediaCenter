import { primaryImage } from '../../api/images';
import { Item } from '../../api/types';
import { Part } from '../../lib/homeLibraries';
import { useData } from '../../lib/useData';
import { COUNT, folderPictures } from './folderPictures';

/** A folder on a wall of photos or videos: the first few of them, and its name. */
export function VideoFolder({ folder, part }: { folder: Item; part?: Part }) {
    const { data } = useData(`pictures.${folder.Id}.${part ?? ''}`, () =>
        folderPictures(folder.Id, part),
    );

    const pictures = Array.from({ length: COUNT }, (_, i) => {
        const item = data?.[i];

        return item && primaryImage(item, 240);
    });

    return (
        <span className="cover-folder">
            <span className="cover-folder-videos">
                {pictures.map((picture, i) => (
                    <span key={i}>{picture && <img src={picture} alt="" draggable={false} />}</span>
                ))}
            </span>
            <span className="cover-folder-name">{folder.Name}</span>
        </span>
    );
}
