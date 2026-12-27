/** The original's FadedTitle: names the page in its top left corner, above the first column. */
export function FadedTitle({ children }: { children: string }) {
    return <h1 className="faded-title">{children}</h1>;
}
