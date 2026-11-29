#!/usr/bin/env bash
# Descarga los recursos CC0 de MakeHuman (LICENSE.ASSETS.md del repositorio) a ./cache
set -euo pipefail
RAW="https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data"
C="$(dirname "$0")/cache"
mkdir -p "$C"/{targets,eyes,rigs}
get() { [ -s "$C/$2" ] || curl -sfL --retry 3 -o "$C/$2" "$RAW/$1" || { echo "FALLÓ $1"; exit 1; }; }

get 3dobjs/base.obj base.obj
for g in male female; do
  for r in caucasian asian african; do get "targets/macrodetails/$r-$g-young.target" "targets/$r-$g-young.target"; done
  for m in minmuscle averagemuscle maxmuscle; do for w in minweight averageweight maxweight; do
    get "targets/macrodetails/universal-$g-young-$m-$w.target" "targets/universal-$g-young-$m-$w.target"; done; done
done
for t in measure/measure-neck-circ measure/measure-bust-circ measure/measure-waist-circ measure/measure-hips-circ measure/measure-shoulder-dist stomach/stomach-pregnant hip/hip-scale-horiz; do
  for d in decr incr; do get "targets/$t-$d.target" "targets/$(basename $t)-$d.target"; done
done
for s in l r; do for p in upperarm lowerarm upperleg lowerleg; do for k in fat muscle; do for d in decr incr; do
  get "targets/armslegs/$s-$p-$k-$d.target" "targets/$s-$p-$k-$d.target"; done; done; done; done
get eyes/high-poly/high-poly.obj eyes/high-poly.obj
get eyes/high-poly/high-poly.mhclo eyes/high-poly.mhclo
get eyes/materials/brown_eye.png eyes/brown_eye.png
get rigs/default.mhskel rigs/default.mhskel
get rigs/default_weights.mhw rigs/default_weights.mhw
echo OK; du -sh "$C"
