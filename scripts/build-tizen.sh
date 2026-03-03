#!/bin/bash

# Tizen Packaging Script for meuPlayer
echo "🚀 Iniciando Build para Tizen OS..."

# 1. Clean previous builds
rm -rf out
rm -f meuPlayer.wgt

# 2. Run Next.js Static Export
echo "📦 Gerando exportação estática..."
BUILD_TIZEN=true npm run build

# 3. Copy config.xml to out folder
echo "⚙️ Copiando configurações Tizen..."
cp public/config.xml out/

# 4. Generate .wgt (Zip)
echo "🤐 Empacotando .wgt..."
cd out
zip -r ../meuPlayer.wgt . *
cd ..

echo "✅ Sucesso! O arquivo 'meuPlayer.wgt' foi gerado."
echo "💡 Agora você pode instalar na TV via Tizen CLI: 'tizen install -n meuPlayer.wgt -t <device_id>'"
