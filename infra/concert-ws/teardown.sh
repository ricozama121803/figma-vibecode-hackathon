#!/usr/bin/env bash
# Deletes every holostage-concert-* resource in the given profile's account (API, Lambda, table, role, logs).
# Usage: AWS_PROFILE=personal ./teardown.sh   (profile is REQUIRED so you never delete from the wrong account)
set -euo pipefail
: "${AWS_PROFILE:?set AWS_PROFILE explicitly, e.g. AWS_PROFILE=personal ./teardown.sh}"
export AWS_REGION=${AWS_REGION:-$(aws configure get region || true)}
export AWS_REGION=${AWS_REGION:-us-west-2}
NAME=holostage-concert${STAGE:+-$STAGE}
echo "Deleting $NAME-* from account $(aws sts get-caller-identity --query Account --output text) ($AWS_PROFILE, $AWS_REGION)"
API_ID=$(aws apigatewayv2 get-apis --query "Items[?Name=='$NAME'].ApiId | [0]" --output text)
[ "$API_ID" != "None" ] && aws apigatewayv2 delete-api --api-id "$API_ID" && echo "  API $API_ID deleted"
aws lambda delete-function --function-name $NAME-ws 2>/dev/null && echo "  Lambda deleted" || true
aws dynamodb delete-table --table-name $NAME-connections >/dev/null 2>&1 && echo "  Table deleted" || true
aws iam delete-role-policy --role-name $NAME-lambda-role --policy-name $NAME-access 2>/dev/null || true
aws iam detach-role-policy --role-name $NAME-lambda-role --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole 2>/dev/null || true
aws iam delete-role --role-name $NAME-lambda-role 2>/dev/null && echo "  IAM role deleted" || true
aws logs delete-log-group --log-group-name /aws/lambda/$NAME-ws 2>/dev/null && echo "  Logs deleted" || true
echo "Done."
