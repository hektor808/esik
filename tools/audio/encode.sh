#!/bin/bash
# wav -> mp3. kullanım: encode.sh <wav klasörü> <oyun/assets/audio>
IN=$1; OUT=$2; mkdir -p "$OUT"
enc() { f=$1; n=$(basename "$f" .wav); case $n in ir_*) b="-b:a 160k";; theme|climb|dawn|esik) b="-b:a 128k";; wind|tone|drone|swell|crowd|day) b="-b:a 96k";; radio|hiss|whistle|stove|tv) b="-b:a 80k -ac 1";; v_*) b="-b:a 80k -ac 1";; *) b="-b:a 96k -ac 1";; esac; ffmpeg -v error -y -i "$f" -codec:a libmp3lame $b -ar 44100 -map_metadata -1 "$OUT/$n.mp3"; }
export -f enc; export OUT; ls "$IN"/*.wav | xargs -P 4 -I{} bash -c 'enc {}'
ls "$OUT" | wc -l; du -sh "$OUT"
