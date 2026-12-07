# QMap
QMap is a service that organizes LLM conversations as a tree.
You can review chat history visually, branch from any point, and keep
"ask later" notes to revisit. After login, registering an LLM API key
enables chat with your chosen provider.

## Stack
- Frontend: Vite + React
- Backend: AWS Lambda (Node.js/TypeScript) + API Gateway (HTTP API)
- Auth: Cognito Hosted UI (PKCE)
- Data: DynamoDB + KMS
- IaC: Terraform
- Hosting: private S3 + CloudFront (Vercel can also host the static frontend)

## Production deployment

The AWS-hosted frontend uses a CloudFront HTTPS URL, Cognito login, and the API Gateway endpoint. The deployment script reads the actual URLs and public client ID from Terraform, so the browser uses the correct authentication and CORS settings. LLM requests use each user's registered API key; API keys are encrypted with KMS before storage.

```bash
# AWS credentials and Terraform 1.13.1 are required.
bash scripts/bootstrap-state.sh
bash scripts/build-lambda.sh
cp infra/terraform/prod.tfvars.example infra/terraform/prod.tfvars
# Set callback URLs/origins and an optional unique Cognito domain prefix.
# Set the account-specific state bucket in backend-prod.hcl when using another AWS account.
terraform -chdir=infra/terraform init -reconfigure -backend-config=backend-prod.hcl
terraform -chdir=infra/terraform plan -var-file=prod.tfvars -out=prod.tfplan
terraform -chdir=infra/terraform apply prod.tfplan
npm ci --prefix frontend
bash scripts/deploy-frontend.sh
```

`enable_static_frontend = true` adds the CloudFront URL to the permitted Cognito callbacks and API origins automatically. AWS charges apply, including the KMS key. Keep the state bucket and KMS key: deleting these resources can make saved API keys and conversation data unrecoverable.

## Validation

```bash
npm ci --prefix backend
npm test --prefix backend
npm ci --prefix frontend
npm test --prefix frontend -- --run
terraform fmt -check -recursive infra/terraform
terraform -chdir=infra/terraform init -backend=false
terraform -chdir=infra/terraform validate
```

GitHub Actions runs these tests, builds the deployable Lambda bundle and static frontend, and validates Terraform without AWS credentials. Production deployment uses the reviewed Terraform plan and the deployment script above.

## 日本語
QMap は、LLM との対話をツリーで整理するサービスです。
LLM とのチャット履歴を視覚的に確認でき、必要な地点から対話を分岐できます。
また、あとで聞く内容をメモしておくことも可能です。
ログイン後に LLM API キーを登録することで、各 LLM とのチャットが有効になります。
