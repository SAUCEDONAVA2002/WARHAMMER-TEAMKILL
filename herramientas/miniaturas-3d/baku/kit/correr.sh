# uso: sh correr.sh archivo.js [params json]
export BAKU_RUNTIME_DIR=C:/Users/emili/AppData/Local/Temp/claude/s/792618023911/scratchpad/baku/rt
R=C:/Users/emili/AppData/Local/Temp/claude/s/792618023911/scratchpad/piloto3d; cd $R
timeout 100 ../baku/app/bin/ba.exe --session kit3d script baku/kit/$1 --root $R --params "${2:-{\}}" | head -c ${3:-1500}; echo
