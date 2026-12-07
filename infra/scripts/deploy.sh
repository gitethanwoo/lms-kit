#!/usr/bin/env bash
# Rolls an image out to the worker, then the web service.
#
# The worker goes first: it applies database migrations when it starts, so the web
# service only switches over once the schema is ready.
#
# Usage: infra/scripts/deploy.sh <image-uri> <cluster> <task-family-prefix>
#   e.g. infra/scripts/deploy.sh 123.dkr.ecr.us-east-1.amazonaws.com/lms-kit-staging:abc123 lms-kit-staging lms-kit-staging
set -euo pipefail

image="$1"
cluster="$2"
prefix="$3"

for role in worker web; do
  family="${prefix}-${role}"
  echo "Registering ${family} with ${image}"

  current=$(aws ecs describe-task-definition --task-definition "$family" --query taskDefinition)
  next=$(echo "$current" | jq --arg image "$image" '
    .containerDefinitions[0].image = $image
    | del(.taskDefinitionArn, .revision, .status, .requiresAttributes, .compatibilities,
          .registeredAt, .registeredBy, .deregisteredAt)')
  revision=$(aws ecs register-task-definition --cli-input-json "$next" \
    --query taskDefinition.taskDefinitionArn --output text)

  echo "Deploying ${revision} to ${role}"
  aws ecs update-service --cluster "$cluster" --service "$role" --task-definition "$revision" >/dev/null
  aws ecs wait services-stable --cluster "$cluster" --services "$role"
done

echo "Deployed ${image}"
