#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# Deploy — copazIA-comercial (NestJS) → Cloud Run  |  projeto GCP: copazai
# Conta: wesllenmedeiros10@gmail.com
#
#   ./cloud-run/deploy-copazia-comercial.sh
#   ./cloud-run/deploy-copazia-comercial.sh menu
#
# Mesmo Postgres do backend (schema comercial).
# =============================================================================

PROJECT_ID="${PROJECT_ID:-copazai}"
REGION="${REGION:-us-east1}"
SERVICE_NAME="${SERVICE_NAME:-copazia-comercial}"
AR_REPOSITORY="${AR_REPOSITORY:-copazia}"
IMAGE_NAME="${IMAGE_NAME:-copazia-comercial}"
IMAGE_TAG="${IMAGE_TAG:-$(date +%Y%m%d-%H%M%S)}"
CLOUDSQL_INSTANCE="${CLOUDSQL_INSTANCE:-copazai:us-east1:copazia-db}"
DB_PASSWORD_SECRET_NAME="${DB_PASSWORD_SECRET_NAME:-copazia-db-password}"
SKIP_BUILD="${SKIP_BUILD:-0}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SELF="$(basename "${BASH_SOURCE[0]}")"
APP_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
ENV_FILE="${SCRIPT_DIR}/env.yaml"
IMAGE_URI="${REGION}-docker.pkg.dev/${PROJECT_ID}/${AR_REPOSITORY}/${IMAGE_NAME}:${IMAGE_TAG}"

if [[ "${1:-}" == "menu" ]]; then
  DEPLOY_MENU=1
  shift
fi

echo "==> Deploy copazia-comercial to Cloud Run"
echo "PROJECT_ID:        ${PROJECT_ID}"
echo "REGION:            ${REGION}"
echo "SERVICE_NAME:      ${SERVICE_NAME}"
echo "IMAGE_URI:         ${IMAGE_URI}"
echo "CLOUDSQL_INSTANCE: ${CLOUDSQL_INSTANCE}"

require_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "ERROR: comando obrigatório não encontrado: $1"
    exit 1
  fi
}

ensure_gcloud_auth() {
  require_cmd gcloud
  if [[ "${DEPLOY_OPEN_GCLOUD_LOGIN:-}" == "1" ]]; then
    gcloud auth login
  fi
  local acc
  acc="$(gcloud auth list --filter=status:ACTIVE --format='value(account)' 2>/dev/null || true)"
  if [[ -z "${acc}" ]]; then
    echo "ERROR: nenhuma conta gcloud ativa. Rode: gcloud auth login"
    exit 1
  fi
  echo "Conta gcloud ativa: ${acc}"
  if ! gcloud auth print-access-token >/dev/null 2>&1; then
    echo "ERROR: sessão gcloud expirada. Rode: gcloud auth login"
    exit 1
  fi
}

deploy_menu_loop() {
  require_cmd gcloud
  while true; do
    cat <<EOF

=== ${SELF} ===
1) Login no Google Cloud (gcloud auth login)
2) Definir projeto (${PROJECT_ID})
3) Continuar: executar deploy (build + Cloud Run)
4) Sair

EOF
    read -r -p "Opção [1-4]: " _menu_choice
    case "${_menu_choice}" in
      1) gcloud auth login ;;
      2) gcloud config set project "${PROJECT_ID}" ;;
      3) return 0 ;;
      4) exit 0 ;;
      *) echo "Opção inválida." ;;
    esac
  done
}

cleanup() {
  [[ -n "${TMP_CLOUDBUILD:-}" && -f "${TMP_CLOUDBUILD}" ]] && rm -f "${TMP_CLOUDBUILD}"
  [[ -n "${TMP_BUILD_LOG:-}" && -f "${TMP_BUILD_LOG}" ]] && rm -f "${TMP_BUILD_LOG}"
}
trap cleanup EXIT

ensure_cloud_build_iam() {
  local acc compute_sa
  acc="$(gcloud auth list --filter=status:ACTIVE --format='value(account)' | head -n1)"
  compute_sa="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
  echo "==> IAM Cloud Build (SA ${compute_sa})"
  gcloud beta services identity create --service=cloudbuild.googleapis.com --project="${PROJECT_ID}" >/dev/null 2>&1 || true
  gcloud iam service-accounts add-iam-policy-binding "${compute_sa}" \
    --project="${PROJECT_ID}" \
    --member="user:${acc}" \
    --role="roles/iam.serviceAccountUser" \
    --quiet >/dev/null
  for role in roles/cloudbuild.builds.builder roles/artifactregistry.writer roles/storage.admin roles/logging.logWriter; do
    gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
      --member="serviceAccount:${compute_sa}" \
      --role="${role}" \
      --condition=None \
      --quiet >/dev/null
  done
}

build_with_cloud_build() {
  echo "==> Build via Cloud Build..."
  TMP_CLOUDBUILD="$(mktemp)"
  cat > "${TMP_CLOUDBUILD}" <<EOF
steps:
  - name: gcr.io/cloud-builders/docker
    args: [build, -f, Dockerfile, --target, production, -t, ${IMAGE_URI}, .]
images:
  - ${IMAGE_URI}
serviceAccount: projects/${PROJECT_ID}/serviceAccounts/${PROJECT_NUMBER}-compute@developer.gserviceaccount.com
options:
  logging: CLOUD_LOGGING_ONLY
EOF
  TMP_BUILD_LOG="$(mktemp)"
  if gcloud builds submit "${APP_ROOT}" --config "${TMP_CLOUDBUILD}" 2>&1 | tee "${TMP_BUILD_LOG}"; then
    return 0
  fi
  if grep -Eq "PERMISSION_DENIED|storage\\.objects\\.get access|Permission 'storage\\.objects\\.get' denied|INVALID_ARGUMENT: could not resolve source" "${TMP_BUILD_LOG}"; then
    echo "WARN: Cloud Build sem permissão. Fallback para Docker local..."
    return 1
  fi
  echo "ERROR: Cloud Build falhou."
  exit 1
}

build_with_local_docker() {
  require_cmd docker
  gcloud auth configure-docker "${REGION}-docker.pkg.dev" --quiet
  docker build -f "${APP_ROOT}/Dockerfile" --target production -t "${IMAGE_URI}" "${APP_ROOT}"
  docker push "${IMAGE_URI}"
}

run_url() {
  gcloud run services describe "$1" --region "${REGION}" --project "${PROJECT_ID}" --format='value(status.url)' 2>/dev/null || true
}

if [[ "${DEPLOY_MENU:-}" == "1" ]]; then
  deploy_menu_loop
fi

ensure_gcloud_auth
gcloud config set project "${PROJECT_ID}" >/dev/null

echo "==> Habilitando APIs..."
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  sqladmin.googleapis.com \
  secretmanager.googleapis.com

PROJECT_NUMBER="$(gcloud projects describe "${PROJECT_ID}" --format='value(projectNumber)')"
CR_SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
for role in roles/cloudsql.client roles/secretmanager.secretAccessor; do
  gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
    --member="serviceAccount:${CR_SA}" \
    --role="${role}" \
    --condition=None \
    --quiet >/dev/null
done
ensure_cloud_build_iam

echo "==> Artifact Registry..."
if ! gcloud artifacts repositories describe "${AR_REPOSITORY}" --location "${REGION}" >/dev/null 2>&1; then
  gcloud artifacts repositories create "${AR_REPOSITORY}" \
    --repository-format=docker \
    --location "${REGION}" \
    --description="CopazIA Docker images"
fi

if [[ "${SKIP_BUILD}" != "1" ]]; then
  if ! build_with_cloud_build; then
    build_with_local_docker
  fi
else
  echo "==> SKIP_BUILD=1 — reutilizando imagem ${IMAGE_URI}"
fi

BACKEND_URL="$(run_url copazia-backend)"
FRONTEND_URL="$(run_url copazia-frontend)"
DB_USERNAME="${DB_USERNAME:-postgres}"

DEPLOY_ARGS=(
  --image "${IMAGE_URI}"
  --region "${REGION}"
  --platform managed
  --allow-unauthenticated
  --port 3002
  --cpu 1
  --memory 512Mi
  --min-instances 0
  --max-instances 10
  --timeout 300
  --cpu-boost
)

if [[ -n "${CLOUDSQL_INSTANCE}" ]]; then
  DEPLOY_ARGS+=(--add-cloudsql-instances "${CLOUDSQL_INSTANCE}")
  DB_HOST_DEFAULT="/cloudsql/${CLOUDSQL_INSTANCE}"
else
  echo "WARN: CLOUDSQL_INSTANCE vazio — o comercial precisa do mesmo Postgres do backend."
  DB_HOST_DEFAULT="${DB_HOST:-}"
fi

UPDATE_VARS="NODE_ENV=production,DB_SCHEMA=comercial,DB_NAME=copazia,DB_PORT=5432,DB_USERNAME=${DB_USERNAME},TYPEORM_SYNC=true"
[[ -n "${DB_HOST_DEFAULT}" ]] && UPDATE_VARS+=",DB_HOST=${DB_HOST_DEFAULT}"
[[ -n "${BACKEND_URL}" ]] && UPDATE_VARS+=",COPAZIA_API_URL=${BACKEND_URL}"
[[ -n "${FRONTEND_URL}" ]] && UPDATE_VARS+=",CORS_ORIGINS=${FRONTEND_URL}"

SECRET_PAIRS=()
if gcloud secrets describe "${DB_PASSWORD_SECRET_NAME}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  SECRET_PAIRS+=("DB_PASSWORD=${DB_PASSWORD_SECRET_NAME}:latest")
elif [[ -n "${DB_PASSWORD:-}" ]]; then
  UPDATE_VARS+=",DB_PASSWORD=${DB_PASSWORD}"
fi

if [[ -f "${ENV_FILE}" ]]; then
  DEPLOY_ARGS+=(--env-vars-file "${ENV_FILE}")
else
  DEPLOY_ARGS+=(--update-env-vars "${UPDATE_VARS}")
fi
if [[ ${#SECRET_PAIRS[@]} -gt 0 ]]; then
  _secret_csv="$(IFS=','; echo "${SECRET_PAIRS[*]}")"
  DEPLOY_ARGS+=(--update-secrets "${_secret_csv}")
fi

echo "==> Deploy Cloud Run..."
gcloud run deploy "${SERVICE_NAME}" "${DEPLOY_ARGS[@]}"

SERVICE_URL="$(run_url "${SERVICE_NAME}")"
echo ""
echo "SUCCESS: ${SERVICE_NAME}"
echo "Service URL: ${SERVICE_URL}"
echo "Image:       ${IMAGE_URI}"
