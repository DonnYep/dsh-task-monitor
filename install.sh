#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
DSH_HOME_DIR="${DSH_HOME:-$HOME/.dsh}"
PROFILE="${1:-${DSH_PROFILE:-}}"

if [[ -z "$PROFILE" ]]; then
  if [[ -f "$DSH_HOME_DIR/profiles/desktop/package.json" ]]; then
    PROFILE="desktop"
  elif [[ -f "$DSH_HOME_DIR/profiles/web/package.json" ]]; then
    PROFILE="web"
  fi
fi

if [[ -z "$PROFILE" ]]; then
  echo "No DSH profile found. Start DSH once, or pass a profile: ./install.sh <profile>" >&2
  exit 1
fi

if [[ ! -f "$DSH_HOME_DIR/profiles/$PROFILE/package.json" ]]; then
  echo "DSH profile '$PROFILE' was not found under $DSH_HOME_DIR/profiles." >&2
  exit 1
fi

if ! command -v dsh >/dev/null 2>&1; then
  echo "The 'dsh' CLI is required for automatic installation on this platform." >&2
  echo "Install DSH's CLI, or install the local directory from the DSH plugin manager: $ROOT" >&2
  exit 1
fi

echo "Installing dsh-task-monitor into DSH profile '$PROFILE'..."
dsh plugin --profile "$PROFILE" add "$ROOT"

if ! grep -q '"dsh-task-monitor"' "$DSH_HOME_DIR/profiles/$PROFILE/package.json"; then
  echo "The dependency is present but the bundle row is missing; reconciling once..." >&2
  dsh plugin --profile "$PROFILE" remove dsh-task-monitor >/dev/null 2>&1 || true
  dsh plugin --profile "$PROFILE" add "$ROOT"
fi

if ! grep -q '"dsh-task-monitor"' "$DSH_HOME_DIR/profiles/$PROFILE/package.json"; then
  echo "Installation did not complete. Check the DSH output above." >&2
  exit 1
fi

echo "Installed. Reload the DSH UI (or fully restart DSH Desktop including its tray process)."
