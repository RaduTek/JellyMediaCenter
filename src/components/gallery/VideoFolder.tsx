import { primaryImage } from '../../api/images';
import { Item } from '../../api/types';
import { useData } from '../../lib/useData';
import { COUNT, folderPictures } from './folderPictures';

/** A folder on a wall of videos: the first few of them, and its name. */
export function VideoFolder({ folder }: { folder: Item }) {
    const { data } = useData(`pictures.${folder.Id}`, () => folderPictures(folder.Id));

    const pictures = Array.from({ length: COUNT }, (_, i) => {
        const video = data?.[i];

        return video && primaryImage(video, 240);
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
