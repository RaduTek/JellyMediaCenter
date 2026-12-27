import { useEffect, useState } from 'react';
import { Item } from '../../api/types';
import { usePlayer } from '../../player/usePlayer';

const FACT = 11_000;

/** One line that cycles through what else there is to say; each fact drops in from above. */
export function Facts({ item }: { item: Item }) {
    const { queue, index } = usePlayer();
    const [turn, setTurn] = useState(0);
    const after = queue[index + 1];

    const facts = [
        queue.length > 1 && `${index + 1} of ${queue.length}`,
        item.ProductionYear,
        after && `Next: ${after.Name}`,
    ].filter(Boolean);

    useEffect(() => {
        const t = setInterval(() => setTurn((n) => n + 1), FACT);

        return () => clearInterval(t);
    }, []);

    const at = (n: number) => facts[n % facts.length];
    const changing = turn > 0 && facts.length > 1;

    return (
        <div className="np-facts">
            {changing && (
                <span key={turn - 1} className="gone">
                    {at(turn - 1)}
                </span>
            )}
            {facts.length > 0 && (
                <span key={changing ? turn : 0} className={changing ? 'come' : ''}>
                    {at(turn)}
                </span>
            )}
        </div>
    );
}
