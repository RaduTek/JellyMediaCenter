/** Held on to, because a browser may drop an image that nothing on the page refers to. */
const kept: HTMLImageElement[] = [];

/**
 * Decode the images that index.html preloads and keep them in memory, so that a background is there
 * from the first frame it is shown in.
 */
export function keepPreloaded() {
    const links = document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="image"]');

    for (const link of links) {
        const image = new Image();
        image.src = link.href;
        kept.push(image);

        // One that fails to load is asked for again by the stylesheet that needs it.
        image.decode().catch(() => {});
    }
}
