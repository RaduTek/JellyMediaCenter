# Jelly Media Center

A Jellyfin web client that looks and moves like Windows 7 Media Center. It is a static React app:
the browser talks to Jellyfin directly, with no backend of its own.

## Run it

    npm install
    npm run dev      # development
    npm run build    # static site in dist/

Copy `dist/` to any web server, in any folder. Routes live in the URL hash, so no rewrite rules are needed.
Edit `config.json` next to `index.html` to prefill the server address:

    { "server": "http://192.168.1.10:8096" }

Browsers can install it as an app of its own (`public/manifest.webmanifest`). That needs https or localhost.
Its icon is the Start orb.

## GitHub Pages

`.github/workflows/pages.yml` builds and publishes every push to `main`. Turn it on once under
Settings > Pages > Source: **GitHub Actions**. Pages are always served over https, so the Jellyfin server has to be too.

## First run

While nobody is signed in, the app opens with the welcome page of Windows Media Center, a carousel about what it can do, with the layout and keyframes of the original (`FR.WelcomeScreen.mcml`). "Continue" leads to a choice between connecting to Jellyfin and the demo mode. Connecting asks for the address of the server and then shows a Quick Connect code; "Sign In Manually" asks for a user name and password instead. Once signed in, the start menu comes in as it does at the end of the intro, and nothing leads back to these pages.
Signing out leads back to the welcome page.
With a mouse or touch, Start is shown in grey on all of these pages except the help, because there is no start menu yet, while Back works wherever there is something to go back to; the full screen button works as everywhere else.

## Demo mode

The demo opens the app on a sample library of music, pictures, videos and a few movies, without a server. All of it is streamed from Wikimedia Commons, so it needs the internet, and a browser that plays VP9 video. Favourites, playlists, watched marks and positions work, but are forgotten when the page is reloaded; the demo itself stays until it is left, under Tasks or in the settings. Help > Demo Media names the authors and licences.

`tools/demo/media.mjs` lists the files. After changing it, build the catalogue again:

    node tools/demo/build.mjs            # writes src/api/demo/catalogue.json
    node tools/demo/build.mjs --check    # only tells whether the files are still there

It only takes files that are in the public domain or under CC0, CC BY or CC BY-SA. Commons refuses clients that ask too often; the tool then waits as long as it is told to.

## Connecting to Jellyfin

- **CORS**: Jellyfin allows every origin by default. If you restricted "CORS hosts" under
  Dashboard > Networking, add this site's origin. A reverse proxy must pass `OPTIONS` requests
  and the `Authorization` header through.
- **HTTPS**: a page served over https cannot call an http Jellyfin server. Use https for both, or http for both.
- The access token is kept in `localStorage`, and appears in media URLs because video elements cannot send headers.

## Intro

Opening the app on the start menu plays the intro of Windows Media Center, with the layers and keyframes of the original (`src/app/introLayers.ts`, and `src/pages/start/launch.ts` for the menu that follows); any key, click or tap skips it. Opened on any other page, the app only fades in from black.
Browsers decide whether a page may make sound before it is first used: installed apps and sites that are visited often usually may, otherwise the intro is silent. It is also silent with the menu sounds turned off, and left out when the system asks for less motion.
When the app opens (`src/lib/autoplay.ts`) it tries to play a moment of silence. If the browser refuses, a dialog asks to allow autoplay for the site, also on the welcome page. "Help" opens the page about it; "Don't show again" can be undone there.

## Libraries

The start menu sorts the libraries of the server by what is in them:

| Library in Jellyfin | On the start menu |
| --- | --- |
| Home videos and photos | Pictures + Videos: "picture library", "video library", or both if it holds both. Each then shows only its own part, also inside of folders |
| Music, music videos | Music |
| Movies, shows | Movies, Shows |
| Playlists | Those with music are a tab of the music library. Any others, and lists without a single playable entry such as an IPTV `.m3u`, are under Extras > Playlists, which is only there if it is needed |
| Everything else | Extras |

Several libraries of a kind go by their own names. Under Settings > Media Library each one can be left out, or be given another type than the one that was recognized. That type decides on its place, name and picture; a library Jellyfin has no type for ("mixed", recordings) also gets the tabs of movies, shows or music. Both are kept in this browser only.

A playlist file has no type in Jellyfin; its first entry decides whether it is music.

## Phones

On phones a full screen notice comes before the intro, and offers to install the app (unless it already runs as one) and to use the full screen. Browsers forget full screen when a page is closed, so it is asked each time the app opens, until "Do not show again" is ticked; the settings can turn it back on (Display, only on phones). Browsers without an install prompt, Safari and Firefox for example, get a hint where to find it in their menu. iPhones only allow full screen for videos, so there the installed app opens without asking anything.

## Mouse and touch

Moving the mouse or touching the screen shows Back, Start and the transport controls; any key hides them again, and so does leaving the mouse alone for 8 seconds. In the player, a tap or click beside the buttons hides them too.
The start menu and galleries follow swipes and two-finger touchpad scrolling. In a gallery only sideways scrolling counts on a touchpad, and a flick lets it glide on, as with a finger; a mouse wheel still moves it column by column. A swipe from the middle of a gallery stops with its first or last column selected; one that begins with that column on the screen goes on round. A tap stops a gallery that is still gliding.
In a gallery, pointing at a cover selects it and a click opens it; with touch, the first tap selects and the second opens. Covers at the edge of the screen scroll into view when selected.

The menu of a movie or a show also changes the size of the covers, with "View large" or "View normal", whichever is not in use. Movies and shows each keep their own, in this browser only.
In the music player, a swipe over the cover slides to the next or the previous song. If the controls and commands were away, they come back once the cover has come to rest.

When the last song ends the queue stays, stopped. Songs that are added then go to its end and play right away; play starts again from the first song.
On the seek bar, two fingers on a touchpad move the position sideways; playback follows once they stop.
The arrows below the song list turn a page. The volume buttons repeat while they are held down.
The settings can enlarge the controls up to twice their size (Interface), and hide the full screen button while full screen is on (Display; phones do so from the start). Without the built-in volume control (Interface), media always plays at full volume and the volume buttons are gone.
On phones and tablets that let web pages vibrate (Android, not iPhones), Interface also offers a light click whenever the selection moves or a tap does something, in five strengths. It is on by default.

## Keys

The app lists these itself, under Tasks > Help, together with a picture of the controller. `src/pages/help/keys.ts` holds the lists and `src/icons/svg/help/controller.svg` the picture: keep them in step with the tables here.

| Key | Action |
| --- | --- |
| Arrows, Enter | Move, select; a held arrow moves ten items per second. Left or right held for 10 seconds in a gallery rushes through it 50 items at a time, until the key is let go |
| Esc or Backspace | Back (playback continues in the corner). In a text field, Backspace goes back once it is empty |
| Letters and digits in a gallery | Jump to the item with that name; keep typing to narrow it down, Backspace takes a letter back |
| Enter on a song | Its details, where it can be played or added to what is playing. In the list of what is playing, it plays the song (or pauses and resumes the one that is playing) |
| Page Up, Page Down | A page of covers or list items |
| Ctrl+D, Menu key or Shift+F10 | Menu of the selected item (also: right mouse button, long press) |
| Home | Start menu |
| Space (in the player), P or the media keys | Play / pause |
| Left / Right in the player | Back 10 s / forward 30 s |
| Enter while watching | Play / pause (with music: the selected command) |
| Up or Down while watching | Details, with audio and subtitles (also: the i button, right mouse button, long press) |
| F, M, + and - | Full screen, mute, volume (F, M and P not in a gallery, where letters jump) |

These are Windows Media Center's own shortcuts:

| Key | Action |
| --- | --- |
| Ctrl+D | Menu of the selected item, details while watching |
| Ctrl+M, Ctrl+I, Ctrl+E | Music, pictures, videos (movies if there are no videos) |
| Ctrl+O or Ctrl+Shift+T | Shows |
| Ctrl+P, Ctrl+Shift+P, Ctrl+Shift+S | Play / pause, play, stop. With nothing playing, the first two play the selected music |
| Ctrl+B, Ctrl+F | Replay, skip (with music: previous, next song) |
| Ctrl+Shift+B, Ctrl+Shift+F | Rewind 10 s, fast forward 30 s; hold to keep going |
| Ctrl+Shift+A, Ctrl+U | Audio and subtitles in the details while watching |
| F8, F9, F10 | Mute, volume down, volume up (unless the built-in volume control is turned off) |
| Alt+Enter | Full screen |

A browser may keep some of these to itself in a normal tab, Ctrl+Shift+T above all.

## Controller

Game controllers work in browsers that know their layout, over https or on localhost, and only while the page has the focus. A browser reports one after the first press of a button. The names are those of an Xbox controller:

| Button | Action |
| --- | --- |
| D-pad, left stick | The arrow keys |
| A, B | Select, back |
| X | Play / pause. With nothing playing, plays the selected music |
| Y | The player; from the music player its song list, and back |
| Menu | Menu of the selected item, details while watching |
| View | Start menu |
| LB, RB | Previous, next tab, or picture of the welcome page. In the player previous, next song, or back 10 s / forward 30 s while watching |
| LT, RT | A page of covers or list items. In the player they move the position, faster the further they are pressed; playback follows once they are let go |
| Right stick up, down, pressed | Volume, mute |
| Right stick left, right | In the player it moves the position, like LT and RT |
| Left stick pressed | Full screen, where the browser allows it from a controller |

The haptics in the settings (Interface) also work with the motors of a controller, once it is connected. Text still needs a keyboard.

## Code

One component per file, with its stylesheet beside it.

- `app/` the shell: which page is shown, keys and pointer behaviour shared by all of them, the moving backdrop, the `Waves` that replace it behind the song list, the `Film` going on behind the start menu, `FullScreenNotice` (what phones are asked before anything else) and the `Opening` (the intro on the start menu, a fade from black on other pages). `Onboarding` takes the place of all pages while nobody is signed in
- `pages/` a folder per screen, with the parts only it uses: `start`, `library` (also folders, continue watching, series with their seasons as tabs, and what came out in a year, with the other years as tabs), `search` (a text box with its results in a list), `photo`, `now-playing` (`Watching` for video, with its `SeekBar` and `Details`, and `Music`, which can show the seek bar too), `welcome` (the carousel of the first run), `setup` (connect or demo), `connect` (the steps of signing in, on `WizardPage`), `settings` (`parts.ts` lists its pages), `help` (`topics.ts` lists its pages; also open to those who are not signed in), `queue` (the song list behind the music player, with its pages to edit and save it)
- `components/` what several screens share: `gallery` (`fastRun.ts` is its fast scrolling), `slide-deck` (details of albums, playlists, songs and videos), `context-menu`, `dialog` (a question in the bottom right corner, asked with `ask` from `lib/dialog.ts`), `mosaic` (the wall of album covers behind music, which the settings can stop or leave out), `overlay` (the mouse and touch controls), `volume-panel` (the volume in the corner while it changes), `inset` (the preview in the corner), `spinner` (a value with - and + buttons), `check-box` (something on or off), `radio-group` (a choice between a few values), `sections` (the list of pages that settings and help are made of), `list-page` (commands on the left and a list of rows beside them, for the song list and the search), `reading` (text that is scrolled with the arrow keys), `faded-title` (the name of a page in its top left corner), `fading-lines` (text that fades out when it takes too many lines), `play-state` (the sign for play, pause, skips and additions on the picture of what is playing), `video-host` (the one video element, and `VideoCopy` for a second picture of it), `clock`
- `icons/` redrawn SVG artwork, one file each in `svg/`; `index.ts` gives them their names. `defs.svg` holds the gradients they share, so icons that use it look incomplete when opened on their own
- `api/` Jellyfin requests, session and image addresses. In `demo/`, `server.ts` answers the same requests from `catalogue.json` while the session is that of the demo
- `player/` the single media element, queue, HLS and progress reporting; `deviceProfile.ts` what this browser can decode
- `input/` keyboard or pointer mode, arrow key focus, `shortcuts.ts` (those of Windows Media Center), `gestures.ts` and `glide.ts` (touch, touchpad and wheel with the settling motion), `useTyping.ts` (jumping to an item by its name), `repeat.ts` (the pace of held keys), `controller.ts` (what the buttons of a controller do) and `pad.ts` (reading them), `press.ts` (the light that crosses a common button, class `btn`)
- `lib/` hash routes, data loading, `libraries.ts` (the libraries with their types, of which `libraryTypes.ts` holds the chosen ones and `hiddenLibraries.ts` those that are left out), `homeLibraries.ts` (what is in the libraries of pictures and videos), `playlists.ts` (which of them are music), formatting, sounds and haptics, `keyframes.ts` (animations with the timing curves of Windows Media Center), `entrance.ts` (pages wait with entering until the intro lets them), `onboarding.ts` (which page is shown while nobody is signed in), `flag.ts` (settings that are on or off), and `unit.ts`: the layout unit `--u`, one pixel of the original at 1366 x 768. `screen.ts` holds the part of the window that is used, which the settings can limit to 16:9 or 4:3; use its `--screen-width` and `--screen-height` instead of `vw` and `vh`
- `styles/` shared styles; `index.css` lists every stylesheet of the app. Their order matters, so add new ones there instead of importing them from components

`api`, `player`, `input` and `lib` do not import from `components` or `pages`, and pages do not import from each other.

The code style is described in [CLAUDE.md](CLAUDE.md). `npm run format` applies what can be applied
automatically, `npm run lint` checks it.

## Artwork and sounds

The logo is our own: a jellyfish in the glass ball of the original Start orb. `tools/logo/orb.svg` is its source, from which `tools/build-logo.sh` makes the pictures of the intro (`public/wmc/intro.*`), `public/icon.svg` and `public/icons/`. The icons that phones cut into shape, `maskable.png` and `apple-touch.png`, have `tools/logo/tile-glass.svg` behind the jellyfish instead of the ball. The small orb in the interface, `src/icons/svg/balls/orb.svg`, is a copy by hand that shares its gradients in `defs.svg`.

The pictures of the carousel (`public/wmc/welcome.*`) are photographs of the app itself with an invented library, whose posters and covers are drawn by code. `tools/welcome/build.mjs` makes them again, for example after the look of a page changed; how to run it is written at its top.

`public/wmc/` holds Windows Media Center artwork upscaled with waifu2x. Rebuild it from `ehres/PNG` with
`tools/upscale-art.sh /path/to/waifu2x-ncnn-vulkan`. `public/wmc/sounds/` holds the
original interface sounds, copied by `tools/copy-sounds.sh`. Images used in CSS are also listed as
`preload` links in `index.html`, so that they are ready before they are first shown; add new ones there. Segoe Media Center fonts are used when installed, otherwise Segoe UI, which is loaded from Microsoft's server, or Selawik when that cannot be reached.

Not affiliated with Microsoft or Jellyfin.
