resource "aws_ecr_repository" "app" {
  name                 = local.prefix
  image_tag_mutability = "MUTABLE"
  force_delete         = !var.deletion_protection

  image_scanning_configuration {
    scan_on_push = true
  }
}

resource "aws_ecr_lifecycle_policy" "app" {
  repository = aws_ecr_repository.app.name

  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Keep the 30 most recent images"
      selection = {
        tagStatus   = "any"
        countType   = "imageCountMoreThan"
        countNumber = 30
      }
      action = { type = "expire" }
    }]
  })
}

resource "aws_ecs_cluster" "this" {
  name = local.prefix
}

resource "aws_cloudwatch_log_group" "app" {
  name              = "/ecs/${local.prefix}"
  retention_in_days = var.log_retention_days
}

# --- Roles ----------------------------------------------------------------------------

data "aws_iam_policy_document" "ecs_tasks_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

# Used by ECS itself: pulls the image, writes logs, reads secrets into the container.
resource "aws_iam_role" "execution" {
  name               = "${local.prefix}-execution"
  assume_role_policy = data.aws_iam_policy_document.ecs_tasks_assume.json
}

resource "aws_iam_role_policy_attachment" "execution" {
  role       = aws_iam_role.execution.name
  policy_arn = "arn:${local.partition}:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

resource "aws_iam_role_policy" "execution_secrets" {
  name = "secrets"
  role = aws_iam_role.execution.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["secretsmanager:GetSecretValue"]
      Resource = [aws_secretsmanager_secret.generated.arn]
    }]
  })
}

# Used by the app: the AWS SDK picks these credentials up automatically, so no keys are configured.
resource "aws_iam_role" "task" {
  name               = "${local.prefix}-task"
  assume_role_policy = data.aws_iam_policy_document.ecs_tasks_assume.json
}

resource "aws_iam_role_policy" "task" {
  name = "app"
  role = aws_iam_role.task.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "Buckets"
        Effect = "Allow"
        Action = [
          "s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:AbortMultipartUpload",
          "s3:ListMultipartUploadParts",
        ]
        Resource = ["${aws_s3_bucket.uploads.arn}/*", "${aws_s3_bucket.video.arn}/*"]
      },
      {
        Sid      = "ListBuckets"
        Effect   = "Allow"
        Action   = ["s3:ListBucket", "s3:ListBucketMultipartUploads"]
        Resource = [aws_s3_bucket.uploads.arn, aws_s3_bucket.video.arn]
      },
      {
        Sid      = "MediaConvert"
        Effect   = "Allow"
        Action   = ["mediaconvert:CreateJob", "mediaconvert:GetJob", "mediaconvert:CancelJob", "mediaconvert:ListJobs"]
        Resource = "*"
      },
      {
        Sid      = "PassMediaConvertRole"
        Effect   = "Allow"
        Action   = "iam:PassRole"
        Resource = aws_iam_role.mediaconvert.arn
        Condition = {
          StringEquals = { "iam:PassedToService" = "mediaconvert.amazonaws.com" }
        }
      },
      {
        Sid      = "Transcribe"
        Effect   = "Allow"
        Action   = ["transcribe:StartTranscriptionJob", "transcribe:GetTranscriptionJob", "transcribe:DeleteTranscriptionJob"]
        Resource = "*"
      },
      {
        Sid      = "MediaEvents"
        Effect   = "Allow"
        Action   = ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:ChangeMessageVisibility", "sqs:GetQueueAttributes"]
        Resource = aws_sqs_queue.media_events.arn
      },
      {
        Sid      = "Email"
        Effect   = "Allow"
        Action   = ["ses:SendEmail", "ses:SendRawEmail"]
        Resource = "*"
      },
      {
        Sid      = "ExecCommand"
        Effect   = "Allow"
        Action   = ["ssmmessages:CreateControlChannel", "ssmmessages:CreateDataChannel", "ssmmessages:OpenControlChannel", "ssmmessages:OpenDataChannel"]
        Resource = "*"
      },
    ]
  })
}

# --- Task definitions -----------------------------------------------------------------

locals {
  image = "${aws_ecr_repository.app.repository_url}:${var.app_image_tag}"

  app_environment = concat(
    [
      { name = "APP_URL", value = local.app_url },
      { name = "AWS_REGION", value = local.region },
      { name = "S3_UPLOADS_BUCKET", value = aws_s3_bucket.uploads.bucket },
      { name = "S3_VIDEO_BUCKET", value = aws_s3_bucket.video.bucket },
      { name = "VIDEO_PATH_PREFIX", value = local.video_path_prefix },
      { name = "MEDIACONVERT_QUEUE_ARN", value = aws_media_convert_queue.this.arn },
      { name = "MEDIACONVERT_ROLE_ARN", value = aws_iam_role.mediaconvert.arn },
      { name = "MEDIA_EVENTS_QUEUE_URL", value = aws_sqs_queue.media_events.url },
      { name = "TRANSCRIBE_JOB_PREFIX", value = "${local.prefix}-" },
      { name = "CLOUDFRONT_KEY_PAIR_ID", value = aws_cloudfront_public_key.video.id },
    ],
    local.has_domain ? [{ name = "SES_FROM_ADDRESS", value = "no-reply@${var.domain_name}" }] : [],
    # Verification emails go out through SES, so this needs the domain.
    local.has_domain && var.require_email_verification ? [{ name = "AUTH_REQUIRE_EMAIL_VERIFICATION", value = "true" }] : [],
  )

  app_secrets = concat(
    [for key in ["DATABASE_URL", "PAYLOAD_SECRET", "BETTER_AUTH_SECRET", "CLOUDFRONT_PRIVATE_KEY"] :
      { name = key, valueFrom = "${aws_secretsmanager_secret.generated.arn}:${key}::" }
    ],
  )

  roles = {
    web = {
      cpu         = var.web_cpu
      memory      = var.web_memory
      environment = local.app_environment
    }
    # Same image. LMS_ROLE=worker makes it apply migrations at startup and run the job queue.
    worker = {
      cpu         = var.worker_cpu
      memory      = var.worker_memory
      environment = concat(local.app_environment, [{ name = "LMS_ROLE", value = "worker" }])
    }
  }
}

resource "aws_ecs_task_definition" "app" {
  for_each = local.roles

  family                   = "${local.prefix}-${each.key}"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = each.value.cpu
  memory                   = each.value.memory
  execution_role_arn       = aws_iam_role.execution.arn
  task_role_arn            = aws_iam_role.task.arn

  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "ARM64"
  }

  container_definitions = jsonencode([{
    name         = "app"
    image        = local.image
    essential    = true
    portMappings = [{ containerPort = 3000, protocol = "tcp" }]
    environment  = each.value.environment
    secrets      = local.app_secrets

    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.app.name
        awslogs-region        = local.region
        awslogs-stream-prefix = each.key
      }
    }
  }])
}

# --- Services -------------------------------------------------------------------------
# CI deploys new images by registering task definition revisions, so the services ignore
# task definition changes made outside OpenTofu.

resource "aws_ecs_service" "web" {
  name                              = "web"
  cluster                           = aws_ecs_cluster.this.id
  task_definition                   = aws_ecs_task_definition.app["web"].arn
  desired_count                     = var.web_min_count
  launch_type                       = "FARGATE"
  enable_execute_command            = true
  health_check_grace_period_seconds = 60

  network_configuration {
    subnets          = aws_subnet.private[*].id
    security_groups  = [aws_security_group.app.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.web.arn
    container_name   = "app"
    container_port   = 3000
  }

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  lifecycle {
    ignore_changes = [task_definition, desired_count]
  }

  depends_on = [aws_lb_listener.http]
}

# Exactly one worker: it applies migrations and runs scheduled jobs, so two must never overlap.
resource "aws_ecs_service" "worker" {
  name                               = "worker"
  cluster                            = aws_ecs_cluster.this.id
  task_definition                    = aws_ecs_task_definition.app["worker"].arn
  desired_count                      = 1
  launch_type                        = "FARGATE"
  enable_execute_command             = true
  deployment_minimum_healthy_percent = 0
  deployment_maximum_percent         = 100

  network_configuration {
    subnets          = aws_subnet.private[*].id
    security_groups  = [aws_security_group.app.id]
    assign_public_ip = false
  }

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  lifecycle {
    ignore_changes = [task_definition]
  }
}

resource "aws_appautoscaling_target" "web" {
  service_namespace  = "ecs"
  resource_id        = "service/${aws_ecs_cluster.this.name}/${aws_ecs_service.web.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  min_capacity       = var.web_min_count
  max_capacity       = var.web_max_count
}

resource "aws_appautoscaling_policy" "web_cpu" {
  name               = "${local.prefix}-web-cpu"
  policy_type        = "TargetTrackingScaling"
  service_namespace  = aws_appautoscaling_target.web.service_namespace
  resource_id        = aws_appautoscaling_target.web.resource_id
  scalable_dimension = aws_appautoscaling_target.web.scalable_dimension

  target_tracking_scaling_policy_configuration {
    target_value = 60

    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
  }
}
