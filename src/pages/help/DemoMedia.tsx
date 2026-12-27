import { useEffect, useState } from 'react';
import { loadCatalogue } from '../../api/demo/catalogue';
import { CreditGroup } from '../../api/demo/types';
import { Reading } from '../../components/reading/Reading';
import { CreditLine } from './CreditLine';

const FAILED = 'The list could not be loaded. Please try again later.';

/** Names the authors of what the demo shows, as the licences ask for. */
export function DemoMedia() {
    const [groups, setGroups] = useState<CreditGroup[]>([]);
    const [error, setError] = useState('');

    useEffect(() => {
        loadCatalogue().then(
            (catalogue) => setGroups(catalogue.credits),
            () => setError(FAILED),
        );
    }, []);

    return (
        <Reading label="Demo media">
            <p>
                The demo streams its media from Wikimedia Commons. The works belong to their
                authors, who share them under the licenses named here. Pictures are shown scaled
                down, and some are cropped as covers.
            </p>
            {error && <p>{error}</p>}
            {groups.map(({ title, credits }) => (
                <section key={title}>
                    <h3>{title}</h3>
                    {credits.map((credit) => (
                        <CreditLine key={credit.page} credit={credit} />
                    ))}
                </section>
            ))}
        </Reading>
    );
}
