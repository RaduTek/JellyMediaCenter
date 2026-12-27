import { Credit } from '../../api/demo/types';

/** The text around it takes clicks for itself, and would stop the links from opening. */
const letThrough = (e: React.MouseEvent) => e.stopPropagation();

export function CreditLine({ credit }: { credit: Credit }) {
    const { title, author, license, licenseUrl, page } = credit;

    const link = (address: string, text: string) => (
        <a href={address} target="_blank" rel="noreferrer" tabIndex={-1} onClick={letThrough}>
            {text}
        </a>
    );

    return (
        <p className="credit">
            {link(page, title)}
            <br />
            {author}, {licenseUrl ? link(licenseUrl, license) : license}
        </p>
    );
}
