import { Catalogue } from './types';

/** Only loaded once it is needed: most people never open the demo. */
export async function loadCatalogue() {
    const { default: catalogue } = await import('./catalogue.json');

    return catalogue as unknown as Catalogue;
}
