/**
 * Where an item ends on the right, as far as anyone can see. A name without a frame round it may
 * take up much less than the width there is for it; such items are marked with "data-loose".
 */
export function endOf(el: HTMLElement) {
    const box = el.getBoundingClientRect();

    if (el.dataset.loose === undefined) {
        return box.right;
    }

    const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let end = box.left;

    while (texts.nextNode()) {
        const text = texts.currentNode;
        const parent = text.parentElement!;
        const holder = parent.closest('.fading-lines') ?? parent;
        const { bottom } = holder.getBoundingClientRect();
        range.selectNodeContents(text);

        for (const line of range.getClientRects()) {
            // Lines that do not fit are cut off, but still have a place.
            if (line.top < bottom - 1) {
                end = Math.max(end, line.right);
            }
        }
    }

    return end > box.left ? Math.min(end, box.right) : box.right;
}
