#!/usr/bin/env bash
# Rebuilds public/wmc from the resources extracted out of ehres.dll (ehres/PNG).
# Usage: tools/upscale-art.sh /path/to/waifu2x-ncnn-vulkan   (also needs ImageMagick)
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
bin=$(realpath "$1")
src=$root/ehres/PNG
out=$root/public/wmc
tmp=$(mktemp -d)
trap 'rm -r "$tmp"' EXIT
mkdir -p "$tmp/in" "$tmp/x4" "$out"
for n in MUSIC MUSIC.PLAYFAVS MOVIES MOVIES.GUIDE PLAYDVD RECORDEDTV PICTURES PICTURES.PLAYFAVS VIDEOS EXTRAS SEARCH.MOVIES SEARCH.MUSIC SEARCH.TV MEDIAONLY; do
  cp "$src/STARTMENU.QUICKLINK.$n.FOCUS.png" "$tmp/in/ql.${n,,}.png"
done
cp "$src/COMMON.ANIMATED.BACKGROUND.png" "$tmp/in/bg.base.png"
for l in 4 5 6; do cp "$src/COMMON.BACKGROUND.LAYER$l.png" "$tmp/in/bg.layer$l.png"; done
cp "$src/COMMON.BACKGROUND.LITESHARD.png" "$tmp/in/bg.shard1.png"
cp "$src/COMMON.BACKGROUND.GOODSHARD.png" "$tmp/in/bg.shard2.png"
cp "$src/SLIDE.BACKGROUND.STRIPE.png" "$tmp/in/deck.stripe.png"
cp "$src/DETAILS.BODY.PANE.png" "$tmp/in/deck.body.png"
cp "$src/DETAILS.COMMAND.BUTTON.GRADIENT.png" "$tmp/in/deck.glow.png"
(cd "$(dirname "$bin")" && "$bin" -i "$tmp/in" -o "$tmp/x4" -n 1 -s 4)
for f in "$tmp"/x4/*.png; do
  magick "$f" -quality 90 -define webp:alpha-quality=95 "$out/$(basename "${f%.png}").webp"
done
# Soft glows and gradients: these only need a smooth enlargement.
glow() { magick "$src/$1.png" -filter Mitchell -resize "${3:-300%}" -quality 90 -define webp:alpha-quality=95 "$out/$2.webp"; }
glow STARTMASK.OVERLAY mask.start
glow NOWPLAYING.LEFT.FOG fog.left
glow NOWPLAYING.RIGHT.FOG fog.right
glow OVERLAYS.VOLUME.BAR.ON volume.bar
glow NOWPLAYING.MUSIC.LEFTMENU.GRADIENT glow.menu
glow NOWPLAYING.MUSIC.META.GRADIENT glow.cover
glow COMMON.BUTTON.LEFT.FOCUS button.focus
glow COMMON.BUTTON.LEFT.FOCUSOVERLAY button.pulse
glow COMMON.BUTTON.RIGHT.FOCUS button.wide.focus
glow COMMON.BUTTON.RIGHT.FOCUSOVERLAY button.wide.pulse
glow COMMON.BUTTON.PRESSEDHIGHLIGHT button.swoosh
glow TURBOSCROLL.POSITIONINDICATOR.BAR turbo.bar
glow TURBOSCROLL.POSITIONINDICATOR.THUMB turbo.thumb
glow AUDIO.NOWPLAYING.BACKGROUND bg.waves
glow BROWSE.LISTVIEWSTRIPTOP glow.above 200%
glow BROWSE.LISTVIEWSTRIP glow.below 200%
glow SELECTOR.FOCUSLOOP.HOTSPOT.HORIZONTAL focus.spot.h 300%
glow SELECTOR.FOCUSLOOP.HOTSPOT.VERTICAL focus.spot.v 300%
glow SELECTOR.FOCUSLOOP.GLOW.TOPLEFT focus.glow.tl 200%
glow SELECTOR.FOCUSLOOP.GLOW.TOPRIGHT focus.glow.tr 200%
glow SELECTOR.FOCUSLOOP.GLOW.BOTTOMLEFT focus.glow.bl 200%
glow BUSY.BACK busy.back
glow BUSY.FRONT busy.front
# The pictures that stand on it are made by tools/welcome.
glow FIRSTRUN.WELCOMECAROUSEL.BACKGROUND welcome.floor 100%
# Waves are repeated sideways: enlarged between two copies, so that the ends still meet.
wave() {
  magick "$src/$1.png" "$src/$1.png" "$src/$1.png" +append -filter Mitchell -resize 200% \
    -gravity center -crop 33.3333%x100%+0+0 +repage -quality 90 -define webp:alpha-quality=95 "$out/$2.webp"
}
wave NOWPLAYING.WAVE.LARGE wave.large
wave NOWPLAYING.WAVE.SMALL wave.small
# The light in the intro. The logo it falls on is made by build-logo.sh.
glow SKITTLE.MIDDLE.PIECE intro.shine 200%
glow SKITTLE.MIDDLE.GLEAM.PIECE intro.glint 200%
glow LAUNCH.FLARE intro.flare 200%
glow COMMON.BACKGROUND.SHARDA1 intro.shaft.a1 100%
glow COMMON.BACKGROUND.SHARDA2 intro.shaft.a2 100%
glow COMMON.BACKGROUND.SHARDB1 intro.shaft.b1 100%
glow COMMON.BACKGROUND.SHARDB2 intro.shaft.b2 100%
glow COMMON.BACKGROUND.LITESHARD intro.shaft.lite 100%
glow COMMON.BACKGROUND.GOODSHARD intro.shaft.good 100%
