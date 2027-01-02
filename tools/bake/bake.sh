#!/bin/bash
# bake.sh <boyut> <spp> <modül...> : dışa aktar, pişir, kodla
# Gerekenler: Node, g++ + Embree 4, Python (numpy, scipy, pillow) ve OpenImageDenoise (oidn.py'ye bak)
cd "$(dirname "$0")"; W=${SP:-$PWD/../../.pisirme}; PY=${PY:-python3}; S=$1; N=$2; shift 2; mkdir -p $W/bake
[ -x $W/baker ] || g++ -O3 -march=native -fopenmp baker.cpp -lembree4 -o $W/baker || exit 1
for m in "$@"; do X=$W/bake/$m$S
  node export.mjs $m $S $X.bin && $W/baker $X.bin $X.out $N || exit 1
  if [ $m = B ]; then SPILL=1 node export.mjs B $S $X.s.bin && $W/baker $X.s.bin $X.s.out $N && export MERGE=$X.s.out; else unset MERGE; fi
  $PY encode.py $m $X.out ../../game/assets/lm ${Q:-84}
  # dokuz numara: örtünün inmiş hâli ayrıca
  if [ $m = N9 ]; then SHEET=1 node export.mjs N9 $S $X.bin && $W/baker $X.bin $X.out $N && SHEET=1 $PY encode.py N9s $X.out ../../game/assets/lm; fi
  rm -f $X.bin $X.out $X.s.bin $X.s.out $X*.iz; done
node ../paket.mjs # köşe ışığı: .json -> .bin
