import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getSession } from '../api/session';
import { askForAutoplay } from '../lib/askForAutoplay';
import { autoplayAllowed } from '../lib/autoplay';
import { endLaunch, holdEntrance, releaseEntrance } from '../lib/entrance';
import { still } from '../lib/motion';
import { onboardingPage } from '../lib/onboarding';
import { decoded } from '../lib/preload';
import { useRoute } from '../lib/router';
import { loadIntro, playIntro } from '../lib/sound';
import { wait } from '../lib/wait';
import { Intro, INTRO_ART } from './Intro';
import { swallowInput } from './swallowInput';

/**
 * The intro goes from "loading" to "playing" and "revealing", when the start menu comes in while
 * the logo goes. It is "leaving" when it was skipped. "fade" is for all other pages.
 */
type Phase = 'loading' | 'playing' | 'revealing' | 'leaving' | 'fade' | 'done';

/** The phases that end by themselves; in milliseconds. */
const NEXT: Partial<Record<Phase, { phase: Phase; after: number }>> = {
    playing: { phase: 'revealing', after: 2350 },
    revealing: { phase: 'done', after: 1700 },
    leaving: { phase: 'done', after: 300 },
    fade: { phase: 'done', after: 1000 },
};

/** The intro does not wait longer than this for its pictures and sound. */
const PATIENCE = 2000;

function firstPhase(route: string[]): Phase {
    if (still()) {
        return 'done';
    }

    if (!getSession()) {
        // The welcome page has an opening of its own.
        return onboardingPage(route) === 'welcome' ? 'done' : 'fade';
    }

    return route.length === 0 ? 'loading' : 'fade';
}

/** What the app opens with: the intro on the start menu, a fade from black on other pages. */
export function Opening() {
    const route = useRoute();
    const [phase, setPhase] = useState(() => firstPhase(route));
    const fadeOut = useRef<(() => void) | null>(null);
    const onStart = route.length === 0;
    const holding = phase === 'loading' || phase === 'playing';

    // Has to be found out before anything is pressed.
    useEffect(() => void autoplayAllowed(), []);

    // The welcome page does this itself, after its own opening.
    useEffect(() => {
        const welcome = !getSession() && onboardingPage(route) === 'welcome';

        if (phase === 'done' && !welcome) {
            void askForAutoplay();
        }
    }, [phase]);

    // The page behind stays hidden until it is its turn.
    useLayoutEffect(() => {
        if (holding) {
            holdEntrance();
        } else if (phase === 'done') {
            endLaunch();
        } else {
            releaseEntrance(phase === 'revealing');
        }
    }, [holding, phase]);

    useEffect(() => {
        if (phase !== 'loading') {
            return;
        }

        let current = true;

        const load = async () => {
            const ready = Promise.allSettled([decoded(INTRO_ART), loadIntro()]);
            await Promise.race([ready, wait(PATIENCE)]);

            if (current) {
                setPhase('playing');
            }
        };

        void load();

        return () => {
            current = false;
        };
    }, [phase]);

    // The sound rings out by itself unless the intro is skipped.
    useEffect(() => {
        if (phase === 'playing') {
            fadeOut.current = playIntro();
        } else if (phase === 'leaving') {
            fadeOut.current?.();
        }
    }, [phase]);

    useEffect(() => {
        const next = NEXT[phase];

        if (!next) {
            return;
        }

        const timer = setTimeout(() => setPhase(next.phase), next.after);

        return () => clearTimeout(timer);
    }, [phase]);

    // Whatever is pressed skips the intro, and does nothing else.
    useEffect(() => {
        if (holding) {
            return swallowInput(() => {
                setPhase((now) => (now === 'loading' ? 'fade' : 'leaving'));
            });
        }
    }, [holding]);

    // Another page was opened meanwhile, from the address bar for example.
    useEffect(() => {
        if (holding && !onStart) {
            setPhase('leaving');
        }
    }, [holding, onStart]);

    if (phase === 'done') {
        return null;
    }

    return (
        <div className="opening" data-phase={phase} aria-hidden>
            {phase !== 'fade' && <Intro playing={phase !== 'loading'} />}
        </div>
    );
}
