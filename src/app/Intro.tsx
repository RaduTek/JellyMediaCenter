import { useLayoutEffect, useRef } from 'react';
import { playTracks } from '../lib/keyframes';
import { u } from '../lib/unit';
import { Layer, LAYERS } from './introLayers';

const source = (art: string) => `./wmc/intro.${art}.webp`;

/** Every picture of the intro, to be loaded before it starts. */
export const INTRO_ART = [...new Set(LAYERS.map(({ art }) => source(art)))];

function place({ size, at, corner, around }: Layer): React.CSSProperties {
    const [width, height] = size;
    const left = corner ? at[0] : at[0] - width / 2;
    const top = corner ? at[1] : at[1] - height / 2;

    return {
        width: u(width),
        height: u(height),
        left: `calc(50% + ${u(left)})`,
        top: `calc(50% + ${u(top)})`,
        transformOrigin: around && `${u(around[0])} ${u(around[1])}`,
    };
}

/** The logo and the light around it, in front of the backdrop of the app. */
export function Intro({ playing }: { playing: boolean }) {
    const root = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        if (!playing) {
            return;
        }

        const animations = LAYERS.map((layer, i) =>
            playTracks(root.current!.children[i], layer.tracks),
        );

        return () => animations.forEach((a) => a.cancel());
    }, [playing]);

    return (
        <div className="intro" ref={root}>
            {LAYERS.map((layer, i) => (
                <img key={i} src={source(layer.art)} style={place(layer)} alt="" />
            ))}
        </div>
    );
}
