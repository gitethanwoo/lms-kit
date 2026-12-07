output "app_url" {
  value = local.app_url
}

output "workos_redirect_uri" {
  description = "Add this as a Redirect URI in the WorkOS dashboard."
  value       = "${local.app_url}/auth/callback"
}

output "workos_secret_name" {
  description = "Set WORKOS_CLIENT_ID and WORKOS_API_KEY in this secret before the app can start."
  value       = aws_secretsmanager_secret.workos.name
}

output "cloudfront_distribution_id" {
  value = aws_cloudfront_distribution.this.id
}

output "ecr_repository_url" {
  value = aws_ecr_repository.app.repository_url
}

output "ecs_cluster_name" {
  value = aws_ecs_cluster.this.name
}

output "ecs_services" {
  value = { web = aws_ecs_service.web.name, worker = aws_ecs_service.worker.name }
}

output "ecs_task_families" {
  value = { for role, definition in aws_ecs_task_definition.app : role => definition.family }
}

output "github_deploy_role_arn" {
  description = "Set as the AWS_DEPLOY_ROLE_ARN variable in the GitHub repository."
  value       = local.deploy_enabled ? aws_iam_role.deploy[0].arn : null
}

output "uploads_bucket" {
  value = aws_s3_bucket.uploads.bucket
}

output "video_bucket" {
  value = aws_s3_bucket.video.bucket
}

output "media_events_queue_url" {
  value = aws_sqs_queue.media_events.url
}
