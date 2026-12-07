# --- MediaConvert -----------------------------------------------------------------------

resource "aws_media_convert_queue" "this" {
  name         = local.prefix
  description  = "Video lessons for ${local.prefix}"
  pricing_plan = "ON_DEMAND"
}

# MediaConvert reads originals from the uploads bucket and writes HLS to the video bucket.
resource "aws_iam_role" "mediaconvert" {
  name = "${local.prefix}-mediaconvert"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "mediaconvert.amazonaws.com" }
      Action    = "sts:AssumeRole"
      Condition = {
        StringEquals = { "aws:SourceAccount" = local.account_id }
      }
    }]
  })
}

resource "aws_iam_role_policy" "mediaconvert" {
  name = "s3"
  role = aws_iam_role.mediaconvert.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["s3:GetObject"]
        Resource = "${aws_s3_bucket.uploads.arn}/*"
      },
      {
        Effect   = "Allow"
        Action   = ["s3:PutObject"]
        Resource = "${aws_s3_bucket.video.arn}/${local.video_path_prefix}/*"
      },
    ]
  })
}

# --- Job results ------------------------------------------------------------------------
# MediaConvert and Transcribe report finished and failed jobs to EventBridge. Rules forward
# this app's jobs to an SQS queue that the worker reads, so nothing needs a public webhook.

resource "aws_sqs_queue" "media_events_dlq" {
  name                      = "${local.prefix}-media-events-dlq"
  message_retention_seconds = 1209600
  sqs_managed_sse_enabled   = true
}

resource "aws_sqs_queue" "media_events" {
  name                       = "${local.prefix}-media-events"
  visibility_timeout_seconds = 120
  message_retention_seconds  = 345600
  sqs_managed_sse_enabled    = true

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.media_events_dlq.arn
    maxReceiveCount     = 5
  })
}

resource "aws_cloudwatch_event_rule" "mediaconvert" {
  name        = "${local.prefix}-mediaconvert"
  description = "MediaConvert jobs in this app's queue finished or failed"

  event_pattern = jsonencode({
    source        = ["aws.mediaconvert"]
    "detail-type" = ["MediaConvert Job State Change"]
    detail = {
      queue  = [aws_media_convert_queue.this.arn]
      status = ["COMPLETE", "ERROR", "CANCELED"]
    }
  })
}

resource "aws_cloudwatch_event_rule" "transcribe" {
  name        = "${local.prefix}-transcribe"
  description = "Transcribe jobs started by this app finished or failed"

  event_pattern = jsonencode({
    source        = ["aws.transcribe"]
    "detail-type" = ["Transcribe Job State Change"]
    detail = {
      TranscriptionJobName   = [{ prefix = "${local.prefix}-" }]
      TranscriptionJobStatus = ["COMPLETED", "FAILED"]
    }
  })
}

locals {
  media_event_rules = {
    mediaconvert = { name = aws_cloudwatch_event_rule.mediaconvert.name, arn = aws_cloudwatch_event_rule.mediaconvert.arn }
    transcribe   = { name = aws_cloudwatch_event_rule.transcribe.name, arn = aws_cloudwatch_event_rule.transcribe.arn }
  }
}

resource "aws_cloudwatch_event_target" "media_events" {
  for_each = local.media_event_rules
  rule     = each.value.name
  arn      = aws_sqs_queue.media_events.arn
}

resource "aws_sqs_queue_policy" "media_events" {
  queue_url = aws_sqs_queue.media_events.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "events.amazonaws.com" }
      Action    = "sqs:SendMessage"
      Resource  = aws_sqs_queue.media_events.arn
      Condition = {
        ArnEquals = { "aws:SourceArn" = [for rule in local.media_event_rules : rule.arn] }
      }
    }]
  })
}
