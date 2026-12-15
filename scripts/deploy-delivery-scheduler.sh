#!/usr/bin/env bash
set -euo pipefail

AWS_BIN="${AWS_BIN:-aws}"
AWS_PROFILE_NAME="${AWS_PROFILE:-amplify-student}"
REGION="${AWS_REGION:-us-east-1}"
FUNCTION_NAME="vitrina-delivery-tick"
LAMBDA_ROLE_NAME="VitrinaDeliveryTickLambdaRole"
RULE_NAME="vitrina-delivery-tick-minute"
ENDPOINT="${VITRINA_JOB_ENDPOINT:-https://vitrina.alejoanaya.dev/api/jobs/delivery-tick}"

if [[ -z "${VITRINA_JOB_SECRET:-}" ]]; then
  echo "VITRINA_JOB_SECRET is required" >&2
  exit 1
fi

account_id=$($AWS_BIN sts get-caller-identity --profile "$AWS_PROFILE_NAME" --query Account --output text)
role_arn="arn:aws:iam::${account_id}:role/${LAMBDA_ROLE_NAME}"

if ! $AWS_BIN iam get-role --profile "$AWS_PROFILE_NAME" --role-name "$LAMBDA_ROLE_NAME" >/dev/null 2>&1; then
  $AWS_BIN iam create-role \
    --profile "$AWS_PROFILE_NAME" \
    --role-name "$LAMBDA_ROLE_NAME" \
    --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}' \
    >/dev/null
fi

$AWS_BIN iam attach-role-policy \
  --profile "$AWS_PROFILE_NAME" \
  --role-name "$LAMBDA_ROLE_NAME" \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole \
  >/dev/null

zip_file=$(mktemp --suffix=.zip)
rm -f "$zip_file"
(
  cd "$(git rev-parse --show-toplevel)/jobs/delivery-tick"
  zip -q "$zip_file" index.mjs
)

if $AWS_BIN lambda get-function --profile "$AWS_PROFILE_NAME" --region "$REGION" --function-name "$FUNCTION_NAME" >/dev/null 2>&1; then
  $AWS_BIN lambda update-function-code \
    --profile "$AWS_PROFILE_NAME" \
    --region "$REGION" \
    --function-name "$FUNCTION_NAME" \
    --zip-file "fileb://$zip_file" \
    >/dev/null
  $AWS_BIN lambda wait function-updated --profile "$AWS_PROFILE_NAME" --region "$REGION" --function-name "$FUNCTION_NAME"
  $AWS_BIN lambda update-function-configuration \
    --profile "$AWS_PROFILE_NAME" \
    --region "$REGION" \
    --function-name "$FUNCTION_NAME" \
    --runtime nodejs22.x \
    --handler index.handler \
    --timeout 30 \
    --memory-size 128 \
    --environment "Variables={VITRINA_JOB_ENDPOINT=$ENDPOINT,VITRINA_JOB_SECRET=$VITRINA_JOB_SECRET}" \
    >/dev/null
else
  $AWS_BIN lambda create-function \
    --profile "$AWS_PROFILE_NAME" \
    --region "$REGION" \
    --function-name "$FUNCTION_NAME" \
    --runtime nodejs22.x \
    --role "$role_arn" \
    --handler index.handler \
    --timeout 30 \
    --memory-size 128 \
    --zip-file "fileb://$zip_file" \
    --environment "Variables={VITRINA_JOB_ENDPOINT=$ENDPOINT,VITRINA_JOB_SECRET=$VITRINA_JOB_SECRET}" \
    >/dev/null
  $AWS_BIN lambda wait function-active --profile "$AWS_PROFILE_NAME" --region "$REGION" --function-name "$FUNCTION_NAME"
fi

function_arn=$($AWS_BIN lambda get-function --profile "$AWS_PROFILE_NAME" --region "$REGION" --function-name "$FUNCTION_NAME" --query Configuration.FunctionArn --output text)
rule_arn=$($AWS_BIN events put-rule \
  --profile "$AWS_PROFILE_NAME" \
  --region "$REGION" \
  --name "$RULE_NAME" \
  --schedule-expression "rate(1 minute)" \
  --state ENABLED \
  --description "Advances Vitrina delivery simulation clocks every minute" \
  --query RuleArn \
  --output text)

$AWS_BIN events put-targets \
  --profile "$AWS_PROFILE_NAME" \
  --region "$REGION" \
  --rule "$RULE_NAME" \
  --targets "Id=delivery-tick,Arn=$function_arn" \
  >/dev/null

$AWS_BIN lambda add-permission \
  --profile "$AWS_PROFILE_NAME" \
  --region "$REGION" \
  --function-name "$FUNCTION_NAME" \
  --statement-id "AllowEventBridgeDeliveryTick" \
  --action lambda:InvokeFunction \
  --principal events.amazonaws.com \
  --source-arn "$rule_arn" \
  >/dev/null 2>&1 || true

rm -f "$zip_file"
printf '%s\n' "Deployed $FUNCTION_NAME with $RULE_NAME"
