# uso: sh run.sh soldado_rifle|soldado_espada|ruina
cd "$(dirname "$0")/.."; export BAKU_RUNTIME_DIR=C:/Users/emili/AppData/Local/Temp/claude/s/792618023911/scratchpad/baku/rt
case $1 in soldado_rifle) P='{"melee":false,"out":"glb/baku_soldado_rifle.glb"}'; J=soldado.js;; soldado_espada) P='{"melee":true,"out":"glb/baku_soldado_espada.glb"}'; J=soldado.js;; ruina) P="$(cat baku/ruina_params.json)"; J=ruina.js;; esac
timeout 90 ../baku/app/bin/ba.exe --session piloto script baku/$J --root C:/Users/emili/AppData/Local/Temp/claude/s/792618023911/scratchpad/piloto3d --params "$P" | grep -oE '"(result|error)".*' | head -c 900; echo
