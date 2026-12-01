#!/usr/bin/env bash
set -euo pipefail

# Dipendenze del progetto
npm install

# Browser Playwright (e librerie di sistema necessarie) per i test e2e,
# Playwright MCP e DevTools (che usano Chromium)
npx --yes playwright install --with-deps

# Firebase CLI (stessa major usata dal workflow di deploy e dal server MCP)
npm install --global firebase-tools@15

# OpenSpec CLI (spec-driven development)
npm install --global @fission-ai/openspec@2.2.0

# Google Cloud CLI dal repository APT ufficiale di Google
# Docs: https://cloud.google.com/sdk/docs/install#deb
sudo apt-get update
sudo apt-get install -y apt-transport-https ca-certificates gnupg curl
curl -fsSL https://packages.cloud.google.com/apt/doc/apt-key.gpg \
  | sudo gpg --dearmor --yes -o /usr/share/keyrings/cloud.google.gpg
echo "deb [signed-by=/usr/share/keyrings/cloud.google.gpg] https://packages.cloud.google.com/apt cloud-sdk main" \
  | sudo tee /etc/apt/sources.list.d/google-cloud-sdk.list > /dev/null
sudo apt-get update
sudo apt-get install -y google-cloud-cli
