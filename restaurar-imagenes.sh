#!/bin/sh
# Restaura las imágenes JPG desde sus archivos base64
mkdir -p client/src/assets
for f in client/src/assets-base64/*.jpg.b64; do
  base64 -d "$f" > "client/src/assets/$(basename "$f" .b64)"
done
echo "Imágenes restauradas en client/src/assets/"
