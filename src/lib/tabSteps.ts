/**
 * Going to the tab beside the current one from anywhere on the page, for the shoulder buttons of a
 * controller. The page that has tabs answers it.
 */
type Step = (by: 1 | -1) => void;

let step: Step | null = null;

export function answerTabs(next: Step | null) {
    step = next;
}

export const stepTabs = (by: 1 | -1) => step?.(by);
