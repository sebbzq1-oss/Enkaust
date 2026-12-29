#!/bin/bash
# pust.sh <skript.mjs> <vystup.txt> [vteřin]: zkouška na oddělené ploše
cd /c/Enkaust
powershell.exe -NoProfile -ExecutionPolicy Bypass -File testy/plocha.ps1 -Prikaz "C:/Enkaust/nastroje/node/node.exe $1" -Vystup "C:/Enkaust/testy/$2" -Vterin "${3:-72}"
[ -n "$TISE" ] || cut -c1-330 "testy/$2"
