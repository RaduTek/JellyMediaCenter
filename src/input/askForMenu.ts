/** Asks for the menu of whatever is selected. */
export const askForMenu = () =>
    void document.activeElement?.dispatchEvent(
        new MouseEvent('contextmenu', { bubbles: true, cancelable: true }),
    );
