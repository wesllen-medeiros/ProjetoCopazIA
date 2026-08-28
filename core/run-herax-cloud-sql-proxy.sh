#!/usr/bin/env bash
# Cloud SQL Auth Proxy — CopazAI (projeto copazai).
# Pré-requisito: gcloud auth application-default login (conta wesllenmedeiros10@gmail.com)
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
PROXY_BIN="${CLOUD_SQL_PROXY_BIN:-$REPO_ROOT/Proxy/cloud-sql-proxy}"
INSTANCE="${CLOUD_SQL_INSTANCE:-}"
PORT="${CLOUD_SQL_PORT:-5435}"

if [[ -z "$INSTANCE" ]]; then
  echo "Defina CLOUD_SQL_INSTANCE (formato projeto:regiao:instancia), ex.:" >&2
  echo "  CLOUD_SQL_INSTANCE=copazai:us-east1:NOME ./core/run-herax-cloud-sql-proxy.sh" >&2
  exit 1
fi

# Instância só com IP privado na VPC: use CLOUD_SQL_PRIVATE_IP=1 (e rede até a VPC — VPN, etc.)
PROXY_EXTRA=()
if [[ "${CLOUD_SQL_PRIVATE_IP:-}" =~ ^(1|true|yes)$ ]]; then
  PROXY_EXTRA+=(--private-ip)
fi

if [[ ! -x "$PROXY_BIN" && -f "$PROXY_BIN" ]]; then
  chmod +x "$PROXY_BIN" 2>/dev/null || true
fi
if [[ ! -f "$PROXY_BIN" ]]; then
  echo "Binário não encontrado: $PROXY_BIN" >&2
  echo "Defina CLOUD_SQL_PROXY_BIN ou instale: gcloud components install cloud-sql-proxy" >&2
  exit 1
fi

exec "$PROXY_BIN" "${PROXY_EXTRA[@]}" "$INSTANCE" --port "$PORT"
