data "aws_caller_identity" "current" {}
data "aws_region" "current" {}
data "aws_partition" "current" {}

locals {
  prefix     = "${var.name}-${var.environment}"
  account_id = data.aws_caller_identity.current.account_id
  region     = data.aws_region.current.region
  partition  = data.aws_partition.current.partition

  has_domain = var.domain_name != null
  app_host   = local.has_domain ? var.domain_name : aws_cloudfront_distribution.this.domain_name
  app_url    = "https://${local.app_host}"

  # The CloudFront path that serves converted video. Objects live under the same prefix in the video bucket.
  video_path_prefix = "video"
}
