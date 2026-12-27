#!/bin/sh
# Rebuilds public/wmc/sounds from the resources extracted out of ehres.dll. They are plain WAV files, copied unchanged.
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
mkdir -p "$root/public/wmc/sounds"
for name in focus select miniselect error intro; do
  cp "$root/ehres/ehres_$(echo $name | tr a-z A-Z)_A.WAV_10.bin" "$root/public/wmc/sounds/$name.wav"
done
