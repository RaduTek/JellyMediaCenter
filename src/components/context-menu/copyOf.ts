/**
 * A picture of an element as it is right now, independent of where in the page its styles came
 * from.
 */
export function copyOf(el: HTMLElement) {
    const copy = el.cloneNode(true) as HTMLElement;
    const from = [el, ...el.querySelectorAll<HTMLElement>('*')];
    const to = [copy, ...copy.querySelectorAll<HTMLElement>('*')];

    from.forEach((source, i) => {
        const look = getComputedStyle(source);

        for (const name of look) {
            to[i].style.setProperty(name, look.getPropertyValue(name));
        }

        to[i].style.transition = 'none';
        to[i].style.animation = 'none';

        for (const name of ['data-nav', 'data-current', 'loading', 'id']) {
            to[i].removeAttribute(name);
        }

        if (!(source instanceof HTMLVideoElement)) {
            return;
        }

        // The film goes on playing in the page; a still of it will do here.
        const still = document.createElement('canvas');
        still.width = source.videoWidth;
        still.height = source.videoHeight;

        if (still.width) {
            still.getContext('2d')!.drawImage(source, 0, 0);
        }

        still.style.cssText = 'width: 100%; height: 100%; object-fit: contain';
        to[i].replaceWith(still);
    });

    Object.assign(copy.style, {
        position: 'absolute',
        inset: '0',
        width: '100%',
        height: '100%',
        margin: '0',
        transform: 'none',
        opacity: '1',
    });

    return copy;
}
