/** The widths Wikimedia Commons makes pictures in. It refuses most others. */
const WIDTHS = [250, 330, 500, 960, 1280, 1920, 3840];

/**
 * The address of a picture that is at least this high, if it exists. In the demo the tag of a
 * picture holds its size and address, "4000x3000 https://.../{width}px-Name.jpg".
 */
export function pictureUrl(tag: string, height: number) {
    const [size, address] = tag.split(' ');
    const [fullWidth, fullHeight] = size.split('x').map(Number);
    const needed = (height * fullWidth) / fullHeight;
    const smaller = WIDTHS.filter((width) => width < fullWidth);
    const width = smaller.find((w) => w >= needed) ?? smaller.at(-1) ?? WIDTHS[0];

    return address.replace('{width}', String(width));
}
