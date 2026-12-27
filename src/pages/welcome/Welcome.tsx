import { useEffect, useState } from 'react';
import { askForAutoplay } from '../../lib/askForAutoplay';
import { still } from '../../lib/motion';
import { decoded } from '../../lib/preload';
import { cameBack, go } from '../../lib/router';
import { loadIntro, playIntro } from '../../lib/sound';
import { wait } from '../../lib/wait';
import { Carousel } from './Carousel';
import { LAUNCH_TIME } from './launch';
import { Arrival } from './Arrival';
import { SLIDES } from './slides';

/**
 * It is black while "loading". The pictures fly in while "launching", and then the carousel is
 * "arriving". It is "ready" once it was used, or right away when one returns to the page.
 */
type Phase = 'loading' | 'launching' | 'arriving' | 'ready';

/** It does not wait longer than this for its pictures and sound. */
const PATIENCE = 4000;
/** Milliseconds until everything has arrived. */
const ARRIVAL = 800;

/** What the app opens with for the first time, after the original's FR.WelcomeScreen.mcml. */
export function Welcome() {
    const [phase, setPhase] = useState<Phase>(() => (still() || cameBack() ? 'ready' : 'loading'));

    useEffect(() => {
        if (phase !== 'loading') {
            return;
        }

        let current = true;

        const load = async () => {
            const pictures = SLIDES.map(({ picture }) => picture);
            const ready = Promise.allSettled([decoded(pictures), loadIntro()]);
            await Promise.race([ready, wait(PATIENCE)]);

            if (current) {
                playIntro();
                setPhase('launching');
            }
        };

        void load();

        return () => {
            current = false;
        };
    }, [phase]);

    useEffect(() => {
        if (phase !== 'launching') {
            return;
        }

        const timer = setTimeout(() => setPhase('arriving'), LAUNCH_TIME);

        return () => clearTimeout(timer);
    }, [phase]);

    useEffect(() => {
        if (phase !== 'arriving' && phase !== 'ready') {
            return;
        }

        const timer = setTimeout(askForAutoplay, phase === 'arriving' ? ARRIVAL : 0);

        return () => clearTimeout(timer);
    }, [phase]);

    const onContinue = () => go('setup');

    return (
        <main className="screen welcome" data-phase={phase}>
            <div className="onboarding-stage">
                {phase === 'launching' && <Arrival />}
                <Carousel onMove={() => setPhase('ready')} onContinue={onContinue} />
                <button className="btn framed welcome-continue" data-nav onClick={onContinue}>
                    Continue
                </button>
                <p className="welcome-hint">Set up Jelly Media Center</p>
            </div>
        </main>
    );
}
