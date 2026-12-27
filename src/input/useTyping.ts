import { RefObject, useEffect, useRef, useState } from 'react';
import { Item } from '../api/types';
import { sound } from '../lib/sound';

/**
 * How long the letters stay, as in the original's JumpControl. The next one after that starts
 * afresh.
 */
const FORGET = 2000;

/**
 * Letters and digits only, without accents, so "spider man" finds "Spider-Man" and "beyonce" finds
 * "Beyoncé".
 */
const plain = (s: string) =>
    s
        .normalize('NFD')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]/gu, '');

/** Lists are sorted without the article, so that is also how titles are looked for first. */
export const withoutArticle = (s: string) => s.replace(/^\W*(the|an?)\s+(?=\S)/i, '');

/** The first item whose name starts like this, or -1. */
function find(items: Item[], text: string) {
    const start = plain(text);
    const at = items.findIndex((i) => plain(withoutArticle(i.Name)).startsWith(start));

    if (at >= 0) {
        return at;
    }

    return items.findIndex((i) => plain(i.Name).startsWith(start));
}

/**
 * Typing a name anywhere on the page jumps to it; every further letter narrows it down. Returns
 * what was typed.
 */
export function useTyping(
    box: RefObject<HTMLElement | null>,
    items: Item[],
    jump: (index: number) => void,
) {
    const [typed, setTyped] = useState('');
    const live = useRef({ items, jump });
    live.current = { items, jump };

    useEffect(() => {
        let text = '';
        let timer = 0;
        /**
         * A key that was used here must not do anything else while it stays down or when it is let
         * go.
         */
        let held = '';

        const show = (next: string) => {
            text = next;
            setTyped(next);
            clearTimeout(timer);

            if (next) {
                timer = window.setTimeout(() => show(''), FORGET);
            }
        };

        const onKey = (e: KeyboardEvent) => {
            if (['Shift', 'CapsLock', 'AltGraph', 'Dead'].includes(e.key) || e.isComposing) {
                return;
            }

            if (e.repeat && held === e.key) {
                return e.preventDefault();
            }

            held = '';
            const { items, jump } = live.current;
            const command = (e.ctrlKey || e.altKey || e.metaKey) && !e.getModifierState('AltGraph');

            // Anything may follow, but only a letter or digit starts it.
            const starts = /[\p{L}\p{N}]/u.test(e.key);
            const letter = !command && e.key.length === 1 && (!!text || starts);

            const undo = !!text && (e.key === 'Backspace' || e.key === 'Escape');

            const elsewhere =
                e.target instanceof HTMLInputElement || box.current?.closest('[inert]');

            if ((!letter && !undo) || elsewhere) {
                if (text) {
                    show('');
                }

                return;
            }

            e.preventDefault();
            held = e.key;

            if (e.key === 'Escape') {
                return show('');
            }

            const next = undo ? text.slice(0, -1) : text + e.key;
            const at = next ? find(items, next) : -1;

            if (next && at < 0) {
                void sound('error');

                return show(text);
            }

            show(next);

            if (next) {
                jump(at);
            }
        };

        // Some browsers press the selected button when Space is let go.
        const onKeyUp = (e: KeyboardEvent) => {
            if (held !== e.key) {
                return;
            }

            held = '';
            e.preventDefault();
        };

        // Before anything else, because some letters are shortcuts elsewhere.
        window.addEventListener('keydown', onKey, true);
        window.addEventListener('keyup', onKeyUp, true);

        return () => {
            clearTimeout(timer);
            window.removeEventListener('keydown', onKey, true);
            window.removeEventListener('keyup', onKeyUp, true);
        };
    }, [box]);

    return typed;
}
