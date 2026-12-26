#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
unset TEST_PREFIX VITE_HUB_URL

if [[ $(node -p 'process.versions.node.split(".")[0]') != 24 ]]; then
  echo 'Node 24 required. Run nvm use in the project root.' >&2
  exit 1
fi

# Collect independent failures so a missing scanner never hides test results.
failed=0
check() {
  printf '\n> %s\n' "$*"
  if ! "$@"; then
    printf 'FAILED: %s\n' "$*" >&2
    failed=1
  fi
}

if command -v gitleaks >/dev/null; then
  check gitleaks git --redact --log-opts=--all
  check gitleaks git --redact --staged
  check gitleaks dir --redact .
else
  echo 'Missing Gitleaks. Install with brew install gitleaks' >&2
  failed=1
fi

if command -v uv >/dev/null; then
  check uv run --locked --group dev semgrep scan \
    --config p/javascript --config p/typescript --config p/react \
    --metrics=off --error --strict --exclude .venv --exclude node_modules --exclude dist --exclude dist-prefix .
else
  echo 'Missing uv. Install uv and run uv sync --locked in the project root.' >&2
  failed=1
fi

# All subsequent project checks require a successful clean install.
npm ci --include=dev --no-audit
check npm audit --include=dev --audit-level=high
check npm run typecheck
check npm run lint
check npm run format:check
check npm test

if npm run build; then
  if command -v gitleaks >/dev/null; then
    check gitleaks dir dist --redact
  fi
  check npm run test:e2e
else
  echo 'Build failed. Skipping checks that require dist/.' >&2
  failed=1
fi
check npm run test:prefix

if (( failed )); then
  echo 'Validation failed. Review the errors above before committing.' >&2
  exit 1
fi
echo 'Validation passed.'
