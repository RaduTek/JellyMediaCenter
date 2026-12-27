export function toggleFullscreen() {
    const change = document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen();

    // Refused by the browser: stay as it is.
    change.catch(() => {});
}
