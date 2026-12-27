/** A television, a laptop and a phone, each showing a photograph of the app (PNG in base64). */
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
</style>
<div class="screen television"></div>
<div class="neck"></div>
<div class="foot"></div>
<div class="screen laptop"></div>
<div class="base"></div>
<div class="notch"></div>
<div class="screen phone"></div>`;
