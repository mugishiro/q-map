#!/usr/bin/env bash
set -euo pipefail

state_region="${AWS_REGION:-ap-northeast-1}"
state_account="$(aws sts get-caller-identity --query Account --output text)"
state_bucket="qmap-tfstate-${state_account}-apne1"
lock_table="qmap-terraform-locks"

if ! aws s3api head-bucket --bucket "$state_bucket" --expected-bucket-owner "$state_account" 2>/dev/null; then
  aws s3api create-bucket --bucket "$state_bucket" --region "$state_region" \
    --create-bucket-configuration "LocationConstraint=${state_region}"
fi
aws s3api put-public-access-block --bucket "$state_bucket" \
  --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
aws s3api put-bucket-versioning --bucket "$state_bucket" --versioning-configuration Status=Enabled
aws s3api put-bucket-encryption --bucket "$state_bucket" \
  --server-side-encryption-configuration '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'

if ! aws dynamodb describe-table --table-name "$lock_table" --region "$state_region" >/dev/null 2>&1; then
  aws dynamodb create-table --table-name "$lock_table" --region "$state_region" \
    --attribute-definitions AttributeName=LockID,AttributeType=S \
    --key-schema AttributeName=LockID,KeyType=HASH --billing-mode PAY_PER_REQUEST >/dev/null
fi
aws dynamodb wait table-exists --table-name "$lock_table" --region "$state_region"
echo "Terraform state storage ready: ${state_bucket}"
