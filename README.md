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

Each account has one active provider, model and API key. Changing them applies to the next question across all conversations, while existing messages are kept. Each request includes only the history from the root to the selected conversation, followed by the new question. Other branches and descendants of that point are excluded.

API settings can remove the saved key without deleting conversations or the selected provider/model. The authenticated settings endpoint accepts `POST /v1/me/settings` with `{ "action": "deleteApiKey" }`. Removal clears the encrypted key and its local cache; a key must be registered again before sending another question. This removes QMap's copy of the key; revocation is managed by the provider.

The saved key is shown masked in its own section, with separate controls to reveal, replace or delete it. An explicit authenticated `POST /v1/me/settings` with `{ "action": "revealApiKey" }` returns only the signed-in user's key and sends `Cache-Control: no-store`. Normal settings responses stay masked. The browser hides revealed keys when the panel closes, the service changes or the tab is hidden.

Move the map with mouse dragging, a vertical mouse wheel, Shift + wheel for horizontal scrolling, two-axis trackpad scrolling, or native touch swipes. A focused map also accepts arrow keys and Page Up/Down. Dragging from a node moves the map without selecting that conversation; a click or tap still selects it.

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
