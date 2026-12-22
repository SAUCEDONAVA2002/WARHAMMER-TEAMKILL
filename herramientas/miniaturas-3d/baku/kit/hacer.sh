# uso: sh hacer.sh cuerpos|equipo archivo.js salida [params]
D=C:/Users/emili/AppData/Local/Temp/claude/s/792618023911/scratchpad/piloto3d
sh $D/baku/kit/correr.sh $2 "${4:-{\}}" 6000 | grep -oE '"(result|error)":.{0,500}' | sed 's/,"summary":.*elapsed_ms/ ms/;s/,"errors".*//'
cd $D && timeout 100 bun empaca.mjs $1 $3
