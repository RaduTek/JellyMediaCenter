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

## GitHub Pages

`.github/workflows/pages.yml` builds and publishes every push to `main`. Turn it on once under
Settings > Pages > Source: **GitHub Actions**. Pages are always served over https, so the Jellyfin server has to be too.

## Connecting to Jellyfin

- **CORS**: Jellyfin allows every origin by default. If you restricted "CORS hosts" under
  Dashboard > Networking, add this site's origin. A reverse proxy must pass `OPTIONS` requests
  and the `Authorization` header through.
- **HTTPS**: a page served over https cannot call an http Jellyfin server. Use https for both, or http for both.
- The access token is kept in `localStorage`, and appears in media URLs because video elements cannot send headers.

## Mouse and touch

Moving the mouse or touching the screen shows Back, Start and the transport controls; any key hides them again.
The start menu and galleries follow swipes and two-finger touchpad scrolling.

## Keys

| Key | Action |
| --- | --- |
| Arrows, Enter | Move, select |
| Esc or Backspace | Back (playback continues in the corner). In a text field, Backspace goes back once it is empty |
| Letters and digits in a gallery | Jump to the item with that name; keep typing to narrow it down, Backspace takes a letter back |
| Page Up, Page Down | A page of covers or list items |
| Ctrl+D, Menu key or Shift+F10 | Menu of the selected item (also: right mouse button, long press) |
| Home | Start menu |
| Space (in the player), P or the media keys | Play / pause |
| Left / Right in the player | Back 10 s / forward 30 s |
| Enter while watching | Play / pause (with music: the selected command) |
| Down while watching | Audio and subtitle menus |
| F, M, + and - | Full screen, mute, volume (F, M and P not in a gallery, where letters jump) |

These are Windows Media Center's own shortcuts:

| Key | Action |
| --- | --- |
| Ctrl+D | Menu of the selected item |
| Ctrl+M, Ctrl+I, Ctrl+E | Music, pictures, videos (movies if there are no home videos) |
| Ctrl+O or Ctrl+Shift+T | TV |
| Ctrl+P, Ctrl+Shift+P, Ctrl+Shift+S | Play / pause, play, stop |
| Ctrl+B, Ctrl+F | Replay, skip (with music: previous, next song) |
| Ctrl+Shift+B, Ctrl+Shift+F | Rewind 10 s, fast forward 30 s; hold to keep going |
| Ctrl+Shift+A, Ctrl+U | Audio and subtitle menus while watching |
| F8, F9, F10 | Mute, volume down, volume up |
| Alt+Enter | Full screen |

A browser may keep some of these to itself in a normal tab, Ctrl+Shift+T above all.

## Code

- `api.ts` Jellyfin requests and session; `profile.ts` what this browser can decode
- `player.ts` the single media element, queue, HLS and progress reporting
- `nav.ts` hash routes and arrow key focus
- `keys.ts` the shortcuts of Windows Media Center
- `input.ts` keyboard or pointer mode, and the layout unit `--u` (one pixel of the original at 1366 x 768)
- `glide.ts` touch, touchpad and wheel gestures with the settling motion
- `Mosaic.tsx` the wall of album covers behind music, on the player and the start menu
- `ContextMenu.tsx` the menu of an item and its library
- `press.ts` the light that crosses a common button (class `btn`) when it is used
- `typing.ts` jumping to an item by typing its name
- `Icons.tsx` redrawn SVG artwork; `Overlay.tsx` the mouse and touch controls
- `Start`, `Library` + `Gallery`, `SlideDeck` (albums and videos), `Details` (series, photos), `NowPlaying` (video) and `Music`, `Login`, `Settings`: the screens

## Artwork and sounds

`public/wmc/` holds Windows Media Center artwork upscaled with waifu2x. Rebuild it from `ehres/PNG` with
`tools/upscale-art.sh /path/to/waifu2x-ncnn-vulkan`. `public/wmc/sounds/` holds the
original interface sounds, copied by `tools/copy-sounds.sh`. Segoe Media Center fonts are used when installed, otherwise Segoe UI, which is loaded from Microsoft's server, or Selawik when that cannot be reached.

Not affiliated with Microsoft or Jellyfin.
