// Measured from the original at 1366 x 768. One "u" is one of its pixels.

const ROW_STOPS = [-3, -2, -1, 0, 1, 2];
const ROW_Y = [189, 259, 329, 423, 714, 784];

/** Vertical centre of a row title, by distance from the selected row. */
export function rowY(d: number) {
    if (d <= -3) {
        return ROW_Y[0] + (d + 3) * 70;
    }

    if (d >= 2) {
        return ROW_Y[5] + (d - 2) * 70;
    }

    const i = ROW_STOPS.findIndex((s) => s > d) - 1;

    return ROW_Y[i] + (ROW_Y[i + 1] - ROW_Y[i]) * (d - ROW_STOPS[i]);
}

/** Horizontal offset of an action from the selected slot. */
export function actionX(d: number) {
    if (d <= 0) {
        return d * 247;
    }

    if (d <= 1) {
        return d * 246;
    }

    return 246 + (d - 1) * 197;
}

/** Colours of a row title: away from the selection, and selected. */
export const DIM = [75, 128, 175];

export const LIT = [238, 238, 239];
