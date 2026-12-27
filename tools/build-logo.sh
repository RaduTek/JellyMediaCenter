#!/usr/bin/env bash
# Makes every picture of the logo from the drawings in tools/logo: the layers of the intro and the app icons.
# Needs ImageMagick with librsvg, and the fonts of Windows Media Center in ehres/ehome.
# The small orb of the interface, src/icons/svg/balls/orb.svg, is a copy by hand.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
logo=$root/tools/logo
fonts=$root/ehres/ehome
public=$root/public
tmp=$(mktemp -d)
trap 'rm -r "$tmp"' EXIT

webp() { magick "$1" -quality 92 -define webp:alpha-quality=95 "$public/wmc/intro.$2.webp"; }

# An average of a picture at many sizes, as something looks that rushes by. The last argument is how
# far above its middle the point lies that it comes from.
# rush INPUT OUTPUT CANVAS FROM% TO% ABOVE
rush() {
  local steps=48 i scale down
  mkdir "$tmp/steps"
  for ((i = 0; i < steps; i++)); do
    scale=$(awk "BEGIN { print $4 + ($5 - $4) * $i / ($steps - 1) }")
    down=$(awk "BEGIN { printf \"%+d\", -$6 * ($scale / (($4 + $5) / 2) - 1) }")
    magick "$1" -resize "$scale%" -background none -gravity center -extent "$3+0$down" "$tmp/steps/$i.miff"
  done
  # Colours and transparency apart, so that what is see-through does not darken the rest.
  magick "$tmp"/steps/*.miff -alpha extract -evaluate-sequence mean "$tmp/alpha.miff"
  magick "$tmp"/steps/*.miff -background black -alpha remove -alpha off -evaluate-sequence mean "$tmp/colour.miff"
  magick "$tmp/alpha.miff" "$tmp/colour.miff" -compose DivideDst -composite \
    "$tmp/alpha.miff" -alpha off -compose CopyOpacity -composite "$2"
  rm -r "$tmp/steps"
}

# The ball, twice the size it is shown at, and its front with the light of the rim left open.
sed '/<!-- glass -->/,/<!-- \/glass -->/d' "$logo/orb.svg" > "$tmp/jellyfish.svg"
for part in "$logo/orb.svg" "$tmp/jellyfish.svg" "$logo/front-mask.svg"; do
  magick -background none -density 192 "$part" "$tmp/$(basename "$part" .svg).png"
done
magick "$tmp/orb.png" "$tmp/front-mask.png" -compose DstIn -composite \
  "$tmp/jellyfish.png" -compose Over -composite "$tmp/front.png"
webp "$tmp/orb.png" ball
webp "$tmp/front.png" front

# Both out of focus, for the moment they rush in.
magick "$tmp/jellyfish.png" -resize 50% "$tmp/jellyfish-small.png"
rush "$tmp/jellyfish-small.png" "$tmp/rush.png" 430x430 88 126 0
magick "$tmp/rush.png" -blur 0x3 -channel A -evaluate multiply 1.3 +channel "$tmp/rush.png"
webp "$tmp/rush.png" emblem.rush
magick "$tmp/orb.png" -resize 50% -background none -gravity center -extent 470x470 -blur 0x9 "$tmp/glow.png"
webp "$tmp/glow.png" glow

# The name, its first word heavier than the others. Drawn at four times the size it is shown at,
# where the original's letters are 52 high; 22 more above and below make room for the "y".
word() {
  magick -background none -fill white -stroke white -strokewidth "$2" -font "$fonts/$1" \
    -pointsize 272 -kerning "$3" "label:$4" "$tmp/$5.png"
}
word segmcr.ttf 2.5 -5 'Jelly' first
word segoemcl.ttf 1.5 -9 'Media Center' rest
magick "$tmp/first.png" -size 34x1 xc:none "$tmp/rest.png" -background none -gravity North +append \
  -trim +repage -splice 0x88 -extent 1976x384 "$tmp/name-large.png"
magick "$tmp/name-large.png" -resize 50% "$tmp/name.png"
webp "$tmp/name.png" name
magick "$tmp/name-large.png" -resize 25% "$tmp/name-small.png"
rush "$tmp/name-small.png" "$tmp/name-rush.png" 1100x220 172 200 480
webp "$tmp/name-rush.png" name.rush

# The app icons: the ball without its shadow.
sed -e 's/viewBox="0 0 330 330" width="330" height="330"/viewBox="25 25 280 280"/' \
  -e 's/ filter="url(#shadow)"//' -e '/id="shadow"/,/<\/filter>/d' -e '/<!--/d' \
  "$logo/orb.svg" > "$public/icon.svg"
magick -background none -density 400 "$public/icon.svg" "$tmp/icon.png"
for size in 192 512; do
  magick "$tmp/icon.png" -resize "${size}x$size" -strip -depth 8 "$public/icons/$size.png"
done

# Phones cut these to a circle, a squircle or a rounded square, so the glass reaches the corners.
# The jellyfish is as large on it as on the ball, which is within the circle that is never cut.
sed 's/viewBox="0 0 330 330" width="330" height="330"/viewBox="27.5 27.5 275 275" width="275" height="275"/' \
  "$tmp/jellyfish.svg" > "$tmp/tile-jellyfish.svg"
for part in "$logo/tile-glass.svg" "$tmp/tile-jellyfish.svg"; do
  magick -background none -density 400 "$part" "$tmp/$(basename "$part" .svg).png"
done
magick "$tmp/tile-glass.png" "$tmp/tile-jellyfish.png" -composite -alpha off "$tmp/tile.png"
magick "$tmp/tile.png" -resize 180x180 -strip -depth 8 "$public/icons/apple-touch.png"
magick "$tmp/tile.png" -resize 512x512 -strip -depth 8 "$public/icons/maskable.png"
