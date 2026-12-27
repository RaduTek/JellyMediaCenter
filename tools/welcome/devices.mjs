/** After the one of the Xbox 360, in white to stand out from the screens. */
const CONTROLLER = `<svg class="controller" viewBox="0 0 360 252">
    <defs>
        <linearGradient id="shell" x2="0" y2="1">
            <stop offset="0" stop-color="#ffffff" />
            <stop offset="0.45" stop-color="#e9ecef" />
            <stop offset="0.8" stop-color="#c3c9d0" />
            <stop offset="1" stop-color="#9aa2ab" />
        </linearGradient>
        <linearGradient id="bumper" x2="0" y2="1">
            <stop offset="0" stop-color="#f2f4f6" />
            <stop offset="1" stop-color="#8c949d" />
        </linearGradient>
        <linearGradient id="trigger" x2="0" y2="1">
            <stop offset="0" stop-color="#767d86" />
            <stop offset="1" stop-color="#33383e" />
        </linearGradient>
        <linearGradient id="dish" x2="0" y2="1">
            <stop offset="0" stop-color="#a3abb4" />
            <stop offset="1" stop-color="#f6f8f9" />
        </linearGradient>
        <linearGradient id="stick" x2="0" y2="1">
            <stop offset="0" stop-color="#a9b0b8" />
            <stop offset="1" stop-color="#666d76" />
        </linearGradient>
        <linearGradient id="hollow" x2="0" y2="1">
            <stop offset="0" stop-color="#6a717a" />
            <stop offset="1" stop-color="#a4abb3" />
        </linearGradient>
        <linearGradient id="silver" x2="0" y2="1">
            <stop offset="0" stop-color="#fdfefe" />
            <stop offset="0.5" stop-color="#c2c8ce" />
            <stop offset="1" stop-color="#eef1f3" />
        </linearGradient>
        <radialGradient id="yellow" cy="0.9" r="0.9">
            <stop offset="0" stop-color="#ffe873" />
            <stop offset="1" stop-color="#d79a00" />
        </radialGradient>
        <radialGradient id="blue" cy="0.9" r="0.9">
            <stop offset="0" stop-color="#6cc0ff" />
            <stop offset="1" stop-color="#0a4fb8" />
        </radialGradient>
        <radialGradient id="red" cy="0.9" r="0.9">
            <stop offset="0" stop-color="#ff8a70" />
            <stop offset="1" stop-color="#bb1410" />
        </radialGradient>
        <radialGradient id="green" cy="0.9" r="0.9">
            <stop offset="0" stop-color="#b4ee62" />
            <stop offset="1" stop-color="#2f8a12" />
        </radialGradient>
    </defs>
    <g fill="url(#trigger)">
        <path d="M76 36C76 14 88 3 104 3C120 3 128 14 130 34Z" />
        <path d="M284 36C284 14 272 3 256 3C240 3 232 14 230 34Z" />
    </g>
    <g fill="url(#bumper)" stroke="#7d858e">
        <path d="M54 66C62 36 84 23 112 23C132 23 146 28 156 37L156 50Z" />
        <path d="M306 66C298 36 276 23 248 23C228 23 214 28 204 37L204 50Z" />
    </g>
    <path
        fill="url(#shell)"
        d="M180 41C152 41 140 33 112 33C78 33 58 48 46 78C28 122 9 176 11 212C13 240 31 250 49 241
            C74 228 88 199 114 188C134 180 226 180 246 188C272 199 286 228 311 241
            C329 250 347 240 349 212C351 176 332 122 314 78C302 48 282 33 248 33
            C220 33 208 41 180 41Z"
    />
    <path
        fill="none"
        stroke="#fff"
        stroke-width="3"
        stroke-opacity="0.9"
        d="M50 80C62 51 80 37 112 37C140 37 152 45 180 45C208 45 220 37 248 37C280 37 298 51 310 80"
    />
    <circle cx="134" cy="142" r="27" fill="url(#dish)" />
    <path
        d="M127 120H141V135H156V149H141V164H127V149H112V135H127Z"
        fill="url(#stick)"
        stroke="#59606a"
        stroke-width="1.5"
        stroke-linejoin="round"
    />
    <circle cx="98" cy="88" r="27" fill="url(#dish)" />
    <circle cx="98" cy="89" r="20" fill="#33383e" />
    <circle cx="98" cy="87" r="19" fill="url(#stick)" />
    <circle cx="98" cy="87" r="12.5" fill="url(#hollow)" />
    <circle cx="226" cy="142" r="27" fill="url(#dish)" />
    <circle cx="226" cy="143" r="20" fill="#33383e" />
    <circle cx="226" cy="141" r="19" fill="url(#stick)" />
    <circle cx="226" cy="141" r="12.5" fill="url(#hollow)" />
    <circle cx="180" cy="86" r="19" fill="#aab1b9" />
    <circle cx="180" cy="86" r="17" fill="url(#silver)" />
    <path d="M180 71.500A14.500 14.500 0 0 0 165.500 86" fill="none" stroke="#7ed321" stroke-width="3.5" />
    <circle cx="180" cy="86" r="10.5" fill="url(#dish)" />
    <g fill="url(#stick)">
        <rect x="136" y="82" width="17" height="10" rx="5" />
        <rect x="207" y="82" width="15" height="10" rx="5" />
    </g>
    <circle cx="262" cy="64" r="13" fill="#8f969e" />
    <circle cx="262" cy="64" r="11.5" fill="url(#yellow)" />
    <ellipse cx="262" cy="59" rx="7.5" ry="4.5" fill="#fff" fill-opacity="0.5" />
    <circle cx="238" cy="88" r="13" fill="#8f969e" />
    <circle cx="238" cy="88" r="11.5" fill="url(#blue)" />
    <ellipse cx="238" cy="83" rx="7.5" ry="4.5" fill="#fff" fill-opacity="0.5" />
    <circle cx="286" cy="88" r="13" fill="#8f969e" />
    <circle cx="286" cy="88" r="11.5" fill="url(#red)" />
    <ellipse cx="286" cy="83" rx="7.5" ry="4.5" fill="#fff" fill-opacity="0.5" />
    <circle cx="262" cy="112" r="13" fill="#8f969e" />
    <circle cx="262" cy="112" r="11.5" fill="url(#green)" />
    <ellipse cx="262" cy="107" rx="7.5" ry="4.5" fill="#fff" fill-opacity="0.5" />
</svg>`;

/**
 * A television, a laptop and a phone, each showing a photograph of the app (PNG in base64), and a
 * game controller in front of them.
 */
export const devices = (television, laptop, phone) => `<!doctype html>
<style>
    body {
        margin: 0;
    }
    div {
        position: absolute;
        box-sizing: border-box;
    }
    .screen {
        border: solid #0b0c0e;
        background: #000 center / 100% 100%;
        box-shadow:
            0 0 0 2px #3c4148,
            0 14px 34px rgb(0 0 0 / 0.55);
    }
    .screen::after {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(118deg, rgb(255 255 255 / 0.2), transparent 38%);
    }
    .television {
        left: 132px;
        top: 96px;
        width: 880px;
        height: 508px;
        border-width: 14px 14px 20px;
        border-radius: 8px;
        background-image: url(data:image/png;base64,${television});
    }
    .neck {
        left: 482px;
        top: 604px;
        width: 180px;
        height: 90px;
        background: linear-gradient(#050607, #24282d);
    }
    .foot {
        left: 372px;
        top: 690px;
        width: 400px;
        height: 20px;
        border-radius: 200px 200px 6px 6px;
        background: linear-gradient(#484e56, #0d0f11);
    }
    .laptop {
        left: 44px;
        top: 394px;
        width: 536px;
        height: 312px;
        border-width: 14px 14px 18px;
        border-radius: 14px 14px 0 0;
        background-image: url(data:image/png;base64,${laptop});
    }
    .base {
        left: 0;
        top: 706px;
        width: 624px;
        height: 30px;
        border-radius: 4px 4px 26px 26px;
        background: linear-gradient(#8d949d, #3a4048 30%, #14171a);
        box-shadow: 0 -1px 0 #b9c0c8;
    }
    .notch {
        left: 262px;
        top: 706px;
        width: 100px;
        height: 9px;
        border-radius: 0 0 8px 8px;
        background: #24282d;
    }
    .phone {
        left: 742px;
        top: 542px;
        width: 382px;
        height: 192px;
        border-width: 9px 22px;
        border-radius: 26px;
        background-image: url(data:image/png;base64,${phone});
    }
    .controller {
        position: absolute;
        left: 548px;
        top: 580px;
        width: 222px;
        filter: drop-shadow(0 6px 10px rgb(0 0 0 / 0.6));
    }
</style>
<div class="screen television"></div>
<div class="neck"></div>
<div class="foot"></div>
<div class="screen laptop"></div>
<div class="base"></div>
<div class="notch"></div>
<div class="screen phone"></div>
${CONTROLLER}`;
