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

Each account can save multiple named API keys, including several keys for the same provider and model. Select a key directly from the list to use it for the next question across all conversations. Each key remembers its model, and existing messages are kept. Each request includes only the history from the root to the selected conversation, followed by the new question. Other branches and descendants of that point are excluded.

API settings opens the key list. Clicking a row selects that key immediately, and a check marks the confirmed active key. Registration adds a key to the list without selecting it, including the first key. Details contains explicit reveal, model editing, key replacement and deletion. There are no tabs or Apply step. Deleting an inactive key keeps the active one; deleting the active key stops new AI requests until another key is selected. Conversations remain available. This removes QMap's copy of the key; revocation is managed by the provider.

The authenticated `POST /v1/me/settings` endpoint accepts `addApiKey` (name, llmProvider, apiKey, optional model, activate), `selectApiKey` (keyId, model), `updateApiKey` (keyId, optional name, model and apiKey), `deleteApiKey` (keyId) and `revealApiKey` (keyId). Only explicit reveal requests return plaintext, with `Cache-Control: no-store`; normal responses contain masked keys. The browser hides revealed keys when the panel closes, the selected key changes or the tab is hidden.

Existing single-key accounts appear as a `legacy` credential and retain that key when settings are next saved. Versioned conditional writes prevent concurrent additions from overwriting other keys. Older clients can continue to save the active provider/model/key, or reveal/delete the active key without a keyId.

Frontend settings state and mutations live in `useApiSettings`; the credential list, key form and reveal field have separate components. `frontend/src/api.ts` handles authentication, JSON requests, error parsing and identifier encoding in one transport function. `backend/src/settings.ts` owns key persistence, encryption, caching, migration and selection; the Lambda entry point handles routing and conversations. The branch favicon is a local SVG with 16px/32px ICO fallbacks.

Move the map with mouse dragging, a vertical mouse wheel, Shift + wheel for horizontal scrolling, two-axis trackpad scrolling, or native touch swipes. A focused map also accepts arrow keys and Page Up/Down. Dragging from a node moves the map without selecting that conversation; a click or tap still selects it.

The landing preview rotates through six conversation topics and 54 tree layouts. It follows several questions along one branch before returning to a previous answer to start another. Every return leads directly to a new question. Only existing nodes are laid out, using the same layout and motion code as the application: a leaf's first child grows directly below it, and an additional child opens a new branch. Each sample starts with three concrete choices, then follows a complete, authored conversation for each choice. For example, the egg-dish sample explores an omelet before returning to the original question to ask about fried rice. Answers stay visible for two seconds, with a slower typing and branch animation. Later branches still follow multiple questions. Saved-question popups and drafts clear when moving to another conversation.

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
npm run typecheck --prefix frontend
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
