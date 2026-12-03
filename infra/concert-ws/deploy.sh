#!/usr/bin/env bash
# Deploys the HOLOSTAGE concert WebSocket backend (API Gateway WebSocket + Lambda + DynamoDB) with the AWS CLI.
# Idempotent-ish: re-running updates the Lambda code. Prints the wss:// URL at the end.
set -euo pipefail
cd "$(dirname "$0")"
# Deploys to your PERSONAL AWS account by default (profile "personal"). Your default profile is left alone.
# In GitHub Actions, credentials come from OIDC (see .github/workflows/ci.yml), so no profile is used.
[ -n "${GITHUB_ACTIONS:-}" ] || export AWS_PROFILE=${AWS_PROFILE:-personal}
export AWS_REGION=${AWS_REGION:-$(aws configure get region || true)}
export AWS_REGION=${AWS_REGION:-us-west-2}
REGION=$AWS_REGION
echo "Deploying with profile '${AWS_PROFILE:-ci}' in $REGION"
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
NAME=holostage-concert${STAGE:+-$STAGE}   # STAGE=dev ./deploy.sh -> separate holostage-concert-dev stack
# Public Supabase URL + anon key (same values the frontend uses) so the Lambda can verify DJs.
ENV_FILE=../../.env.local
SB_URL=${SUPABASE_URL:-$(grep -E '^VITE_SUPABASE_URL=' $ENV_FILE 2>/dev/null | cut -d= -f2-)}
SB_KEY=${SUPABASE_ANON_KEY:-$(grep -E '^VITE_SUPABASE_ANON_KEY=' $ENV_FILE 2>/dev/null | cut -d= -f2-)}
[ -n "$SB_URL" ] && [ -n "$SB_KEY" ] || { echo "Missing Supabase URL/anon key (.env.local)"; exit 1; }
TABLE=$NAME-connections
ROLE=$NAME-lambda-role
FN=$NAME-ws

echo "== DynamoDB"
if ! aws dynamodb describe-table --table-name $TABLE >/dev/null 2>&1; then
  aws dynamodb create-table --table-name $TABLE --attribute-definitions AttributeName=id,AttributeType=S \
    --key-schema AttributeName=id,KeyType=HASH --billing-mode PAY_PER_REQUEST >/dev/null
  aws dynamodb wait table-exists --table-name $TABLE
  aws dynamodb update-time-to-live --table-name $TABLE --time-to-live-specification Enabled=true,AttributeName=ttl >/dev/null
fi

echo "== IAM role"
if ! aws iam get-role --role-name $ROLE >/dev/null 2>&1; then
  aws iam create-role --role-name $ROLE --assume-role-policy-document \
    '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}' >/dev/null
  aws iam attach-role-policy --role-name $ROLE --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
  NEW_ROLE=1
fi
aws iam put-role-policy --role-name $ROLE --policy-name $NAME-access --policy-document "{\"Version\":\"2012-10-17\",\"Statement\":[
  {\"Effect\":\"Allow\",\"Action\":[\"dynamodb:PutItem\",\"dynamodb:DeleteItem\",\"dynamodb:GetItem\",\"dynamodb:Scan\"],\"Resource\":\"arn:aws:dynamodb:$REGION:$ACCOUNT:table/$TABLE\"},
  {\"Effect\":\"Allow\",\"Action\":\"execute-api:ManageConnections\",\"Resource\":\"arn:aws:execute-api:$REGION:$ACCOUNT:*/*\"}]}"
ROLE_ARN=$(aws iam get-role --role-name $ROLE --query Role.Arn --output text)
[ "${NEW_ROLE:-}" = 1 ] && { echo "   waiting for IAM propagation"; sleep 12; }

echo "== Lambda"
rm -f fn.zip && zip -q fn.zip index.mjs
if aws lambda get-function --function-name $FN >/dev/null 2>&1; then
  aws lambda update-function-code --function-name $FN --zip-file fileb://fn.zip >/dev/null
  aws lambda wait function-updated --function-name $FN
  aws lambda update-function-configuration --function-name $FN \
    --environment "Variables={TABLE=$TABLE,SUPABASE_URL=$SB_URL,SUPABASE_ANON_KEY=$SB_KEY}" >/dev/null
  aws lambda wait function-updated --function-name $FN
else
  aws lambda create-function --function-name $FN --runtime nodejs20.x --handler index.handler --role "$ROLE_ARN" \
    --zip-file fileb://fn.zip --timeout 10 --memory-size 256 --environment "Variables={TABLE=$TABLE,SUPABASE_URL=$SB_URL,SUPABASE_ANON_KEY=$SB_KEY}" >/dev/null
  aws lambda wait function-active --function-name $FN
fi
FN_ARN=$(aws lambda get-function --function-name $FN --query Configuration.FunctionArn --output text)

echo "== API Gateway WebSocket"
API_ID=$(aws apigatewayv2 get-apis --query "Items[?Name=='$NAME'].ApiId | [0]" --output text)
if [ "$API_ID" = "None" ] || [ -z "$API_ID" ]; then
  API_ID=$(aws apigatewayv2 create-api --name $NAME --protocol-type WEBSOCKET --route-selection-expression '$request.body.action' --query ApiId --output text)
  INT_ID=$(aws apigatewayv2 create-integration --api-id $API_ID --integration-type AWS_PROXY \
    --integration-uri "arn:aws:apigateway:$REGION:lambda:path/2015-03-31/functions/$FN_ARN/invocations" --query IntegrationId --output text)
  for R in '$connect' '$disconnect' '$default'; do
    aws apigatewayv2 create-route --api-id $API_ID --route-key "$R" --target integrations/$INT_ID >/dev/null
  done
  aws apigatewayv2 create-stage --api-id $API_ID --stage-name prod --auto-deploy >/dev/null
  aws apigatewayv2 create-deployment --api-id $API_ID --stage-name prod >/dev/null
  aws lambda add-permission --function-name $FN --statement-id apigw-$API_ID --action lambda:InvokeFunction \
    --principal apigateway.amazonaws.com --source-arn "arn:aws:execute-api:$REGION:$ACCOUNT:$API_ID/*" >/dev/null
fi

echo "== Cost guards"
# Throttle the WebSocket API so a runaway client can't run up a bill (fine for a demo crowd).
aws apigatewayv2 update-stage --api-id $API_ID --stage-name prod \
  --default-route-settings ThrottlingRateLimit=25,ThrottlingBurstLimit=50 >/dev/null
# Keep logs for 3 days only.
aws logs create-log-group --log-group-name /aws/lambda/$FN 2>/dev/null || true
aws logs put-retention-policy --log-group-name /aws/lambda/$FN --retention-in-days 3

echo "WSS_URL=wss://$API_ID.execute-api.$REGION.amazonaws.com/prod"
