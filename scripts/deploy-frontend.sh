#!/usr/bin/env bash
set -euo pipefail

project_dir="$(cd "$(dirname "$0")/.." && pwd)"
terraform_dir="${project_dir}/infra/terraform"
terraform_cli="${TERRAFORM_BIN:-terraform}"
deployment_outputs="$("$terraform_cli" -chdir="$terraform_dir" output -json)"

read_output() {
  printf '%s' "$deployment_outputs" | node -e '
    const data = JSON.parse(require("fs").readFileSync(0, "utf8"));
    const value = data[process.argv[1]]?.value;
    if (typeof value !== "string" || !value) throw new Error("Missing deployment output");
    process.stdout.write(value);
  ' "$1"
}

frontend_url="$(read_output frontend_url)"
frontend_bucket="$(read_output frontend_bucket)"
distribution_id="$(read_output frontend_distribution_id)"
api_endpoint="$(read_output http_api_endpoint)"
client_id="$(read_output cognito_user_pool_client_id)"
cognito_domain="$(read_output cognito_domain)"

cd "${project_dir}/frontend"
VITE_API_BASE_URL="$api_endpoint" \
VITE_COGNITO_CLIENT_ID="$client_id" \
VITE_COGNITO_DOMAIN="$cognito_domain" \
VITE_COGNITO_REDIRECT_URI="${frontend_url}/" \
VITE_COGNITO_LOGOUT_URI="${frontend_url}/" \
VITE_AWS_REGION="${AWS_REGION:-ap-northeast-1}" \
  npm run build -- --mode prod

aws s3 sync dist/ "s3://${frontend_bucket}/" --cache-control public,max-age=300 --delete --only-show-errors
invalidation_id="$(aws cloudfront create-invalidation --distribution-id "$distribution_id" \
  --paths '/*' --query Invalidation.Id --output text)"
aws cloudfront wait invalidation-completed --distribution-id "$distribution_id" --id "$invalidation_id"
echo "Published: ${frontend_url}"
