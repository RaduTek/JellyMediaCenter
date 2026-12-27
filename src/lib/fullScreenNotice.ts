import { createFlag } from './flag';
import { canFullscreen } from './fullscreen';
import { canInstall } from './install';
import { onPhone } from './phone';

/** Whether phones see the full screen notice. "Do not show again" and the settings change it. */
export const showFullScreenNotice = createFlag('jmc.fullScreenNotice', true);

/** An installed app on an iPhone, for example, has nothing to ask. */
export const hasFullScreenNotice = onPhone && (canInstall || canFullscreen);
