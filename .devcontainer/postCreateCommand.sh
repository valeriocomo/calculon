#!/usr/bin/env bash
set -euo pipefail

# Dipendenze del progetto
npm install

# Chromium (e librerie di sistema necessarie) per Playwright MCP e DevTools
npx --yes playwright install --with-deps chromium
