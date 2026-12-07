# Uploads: originals of everything people upload (worksheets, images, submissions, source video).
resource "aws_s3_bucket" "uploads" {
  bucket        = "${local.prefix}-uploads-${local.account_id}"
  force_destroy = !var.deletion_protection
}

# Video: converted HLS renditions, captions and thumbnails, served through CloudFront under /video/.
resource "aws_s3_bucket" "video" {
  bucket        = "${local.prefix}-video-${local.account_id}"
  force_destroy = !var.deletion_protection
}

locals {
  bucket_ids = {
    uploads = aws_s3_bucket.uploads.id
    video   = aws_s3_bucket.video.id
  }
}

resource "aws_s3_bucket_public_access_block" "this" {
  for_each                = local.bucket_ids
  bucket                  = each.value
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_ownership_controls" "this" {
  for_each = local.bucket_ids
  bucket   = each.value

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "this" {
  for_each = local.bucket_ids
  bucket   = each.value

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "uploads" {
  bucket = aws_s3_bucket.uploads.id

  # Payload cleans up abandoned multipart uploads itself; this is the safety net its docs recommend.
  rule {
    id     = "abort-incomplete-multipart-uploads"
    status = "Enabled"
    filter {}

    abort_incomplete_multipart_upload {
      days_after_initiation = 7
    }
  }
}

# Browsers upload straight to S3 (Payload clientUploads), so the bucket accepts PUTs from the app.
resource "aws_s3_bucket_cors_configuration" "uploads" {
  bucket = aws_s3_bucket.uploads.id

  cors_rule {
    allowed_origins = [local.app_url]
    allowed_methods = ["GET", "HEAD", "PUT"]
    allowed_headers = ["*"]
    expose_headers  = ["ETag"] # multipart uploads read each part's ETag
    max_age_seconds = 3000
  }
}

# Only CloudFront can read the video bucket, and only the /video/ prefix.
resource "aws_s3_bucket_policy" "video" {
  bucket = aws_s3_bucket.video.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "CloudFrontRead"
      Effect    = "Allow"
      Principal = { Service = "cloudfront.amazonaws.com" }
      Action    = "s3:GetObject"
      Resource  = "${aws_s3_bucket.video.arn}/${local.video_path_prefix}/*"
      Condition = {
        StringEquals = { "AWS:SourceArn" = aws_cloudfront_distribution.this.arn }
      }
    }]
  })

  depends_on = [aws_s3_bucket_public_access_block.this]
}
