#!/usr/bin/env bash
# One-time setup so GitHub Actions can deploy the concert backend to your PERSONAL AWS account
# without any stored AWS keys (OIDC). Creates:
#   - the GitHub OIDC identity provider (if missing)
#   - role holostage-github-deploy, assumable ONLY by pushes to main of this repo, and only allowed
#     to touch holostage-concert* resources
# then stores AWS_ROLE_ARN + the public Supabase URL/anon key as GitHub repo variables.
set -euo pipefail
cd "$(dirname "$0")"
export AWS_PROFILE=${AWS_PROFILE:-personal}
REGION=${AWS_REGION:-us-west-2}
REPO=${REPO:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
ROLE=holostage-github-deploy
PROVIDER=arn:aws:iam::$ACCOUNT:oidc-provider/token.actions.githubusercontent.com
# GitHub's OIDC "sub" claim may use immutable ids (repo:owner@id/name@id); ask GitHub for the exact prefix.
SUB_PREFIX=$(gh api repos/$REPO/actions/oidc/customization/sub -q '.sub_claim_prefix // empty' 2>/dev/null || true)
SUB_PREFIX=${SUB_PREFIX:-repo:$REPO}
echo "Account $ACCOUNT (profile $AWS_PROFILE), repo $REPO, sub $SUB_PREFIX:ref:refs/heads/main"

if ! aws iam get-open-id-connect-provider --open-id-connect-provider-arn $PROVIDER >/dev/null 2>&1; then
  aws iam create-open-id-connect-provider --url https://token.actions.githubusercontent.com \
    --client-id-list sts.amazonaws.com --thumbprint-list 6938fd4d98bab03faadb97b34396831e3780aea1 >/dev/null
  echo "Created GitHub OIDC provider"
fi

TRUST="{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Principal\":{\"Federated\":\"$PROVIDER\"},
  \"Action\":\"sts:AssumeRoleWithWebIdentity\",\"Condition\":{
    \"StringEquals\":{\"token.actions.githubusercontent.com:aud\":\"sts.amazonaws.com\",
                     \"token.actions.githubusercontent.com:sub\":\"$SUB_PREFIX:ref:refs/heads/main\"}}}]}"
if aws iam get-role --role-name $ROLE >/dev/null 2>&1; then
  aws iam update-assume-role-policy --role-name $ROLE --policy-document "$TRUST"
else
  aws iam create-role --role-name $ROLE --assume-role-policy-document "$TRUST" --max-session-duration 3600 >/dev/null
fi

aws iam put-role-policy --role-name $ROLE --policy-name deploy-holostage-concert --policy-document "{\"Version\":\"2012-10-17\",\"Statement\":[
  {\"Effect\":\"Allow\",\"Action\":\"lambda:*\",\"Resource\":\"arn:aws:lambda:$REGION:$ACCOUNT:function:holostage-concert*\"},
  {\"Effect\":\"Allow\",\"Action\":\"dynamodb:*\",\"Resource\":\"arn:aws:dynamodb:$REGION:$ACCOUNT:table/holostage-concert*\"},
  {\"Effect\":\"Allow\",\"Action\":[\"iam:GetRole\",\"iam:CreateRole\",\"iam:AttachRolePolicy\",\"iam:PutRolePolicy\",\"iam:PassRole\"],\"Resource\":\"arn:aws:iam::$ACCOUNT:role/holostage-concert*\"},
  {\"Effect\":\"Allow\",\"Action\":[\"apigateway:GET\",\"apigateway:POST\",\"apigateway:PATCH\",\"apigateway:PUT\"],\"Resource\":\"arn:aws:apigateway:$REGION::/apis*\"},
  {\"Effect\":\"Allow\",\"Action\":[\"logs:CreateLogGroup\",\"logs:PutRetentionPolicy\",\"logs:DescribeLogGroups\"],\"Resource\":\"*\"}]}"

ARN=arn:aws:iam::$ACCOUNT:role/$ROLE
gh variable set AWS_ROLE_ARN --repo "$REPO" --body "$ARN"
gh variable set AWS_REGION --repo "$REPO" --body "$REGION"
# Public values (the same ones shipped in the frontend bundle), used by the Lambda to verify DJs.
gh variable set SUPABASE_URL --repo "$REPO" --body "$(grep -E '^VITE_SUPABASE_URL=' ../../.env.local | cut -d= -f2-)"
gh variable set SUPABASE_ANON_KEY --repo "$REPO" --body "$(grep -E '^VITE_SUPABASE_ANON_KEY=' ../../.env.local | cut -d= -f2-)"
echo "Done. GitHub Actions will deploy the backend on every push to main as $ARN"
