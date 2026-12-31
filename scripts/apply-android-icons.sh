#!/usr/bin/env bash
set -euo pipefail

RES_DIR="android/app/src/main/res"
ICON_SRC="public/pwa-512x512.png"
MASKABLE_SRC="public/pwa-maskable-512x512.png"

if [ ! -d "$RES_DIR" ]; then
  echo "Android res directory not found: $RES_DIR"
  exit 1
fi

if [ ! -f "$ICON_SRC" ]; then
  echo "Source icon not found: $ICON_SRC"
  exit 1
fi

# Resize launcher icons for every Android density
declare -A LEGACY_SIZES=(
  ["mdpi"]=48
  ["hdpi"]=72
  ["xhdpi"]=96
  ["xxhdpi"]=144
  ["xxxhdpi"]=192
)

declare -A FOREGROUND_SIZES=(
  ["mdpi"]=108
  ["hdpi"]=162
  ["xhdpi"]=216
  ["xxhdpi"]=324
  ["xxxhdpi"]=432
)

for density in "${!LEGACY_SIZES[@]}"; do
  size="${LEGACY_SIZES[$density]}"
  fg_size="${FOREGROUND_SIZES[$density]}"
  out_dir="$RES_DIR/mipmap-$density"
  mkdir -p "$out_dir"

  convert "$ICON_SRC" -resize "${size}x${size}" "$out_dir/ic_launcher.png"
  convert "$ICON_SRC" -resize "${size}x${size}" \( +clone -threshold -1 -negate -fill white -draw "circle $((size/2)),$((size/2)) $((size/2)),0" \) -alpha off -compose CopyOpacity -composite "$out_dir/ic_launcher_round.png"

  if [ -f "$MASKABLE_SRC" ]; then
    convert "$MASKABLE_SRC" -resize "${fg_size}x${fg_size}" "$out_dir/ic_launcher_foreground.png"
  else
    convert "$ICON_SRC" -resize "${fg_size}x${fg_size}" "$out_dir/ic_launcher_foreground.png"
  fi
done

# Brand adaptive icon background color (#141311 Espresso Noir)
VALUES_DIR="$RES_DIR/values"
mkdir -p "$VALUES_DIR"
cat > "$VALUES_DIR/ic_launcher_background.xml" <<'EOF'
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#141311</color>
</resources>
EOF

echo "Athar Café Android icons applied successfully."
