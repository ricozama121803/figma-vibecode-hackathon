#!/usr/bin/env bash
# Creates a $3/month cost budget on your PERSONAL account with email alerts.
# Usage: ./budget.sh you@example.com
# Alerts: actual spend hits 50% ($1.50) and 100% ($3), or AWS forecasts you'll pass $3 this month.
# Note: AWS budgets alert, they don't hard-stop. If an alert ever fires, run ./teardown.sh to delete everything.
set -euo pipefail
EMAIL=${1:?usage: ./budget.sh you@example.com}
export AWS_PROFILE=${AWS_PROFILE:-personal}
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
sub="[{\"SubscriptionType\":\"EMAIL\",\"Address\":\"$EMAIL\"}]"
aws budgets create-budget --account-id "$ACCOUNT" \
  --budget '{"BudgetName":"monthly-3-dollars","BudgetLimit":{"Amount":"3","Unit":"USD"},"TimeUnit":"MONTHLY","BudgetType":"COST"}' \
  --notifications-with-subscribers "[
    {\"Notification\":{\"NotificationType\":\"ACTUAL\",\"ComparisonOperator\":\"GREATER_THAN\",\"Threshold\":50,\"ThresholdType\":\"PERCENTAGE\"},\"Subscribers\":$sub},
    {\"Notification\":{\"NotificationType\":\"ACTUAL\",\"ComparisonOperator\":\"GREATER_THAN\",\"Threshold\":100,\"ThresholdType\":\"PERCENTAGE\"},\"Subscribers\":$sub},
    {\"Notification\":{\"NotificationType\":\"FORECASTED\",\"ComparisonOperator\":\"GREATER_THAN\",\"Threshold\":100,\"ThresholdType\":\"PERCENTAGE\"},\"Subscribers\":$sub}]"
echo "Budget 'monthly-3-dollars' created on account $ACCOUNT (profile $AWS_PROFILE). Alerts go to $EMAIL."
