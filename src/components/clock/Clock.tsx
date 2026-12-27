import { useEffect, useState } from 'react';

export function Clock() {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const t = setInterval(() => setNow(new Date()), 5000);

        return () => clearInterval(t);
    }, []);

    return (
        <time className="clock">
            {now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
        </time>
    );
}
