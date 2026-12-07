variable "name" {
  description = "Short name used as a prefix for every resource."
  type        = string
  default     = "lms-kit"
}

variable "environment" {
  description = "Environment name, for example staging or production."
  type        = string
}

# --- Domain ---------------------------------------------------------------------------

variable "domain_name" {
  description = "Custom domain for the app (for example learn.example.edu). Null serves the app on the CloudFront domain."
  type        = string
  default     = null
}

variable "route53_zone_id" {
  description = "Route 53 hosted zone for domain_name. Required when domain_name is set."
  type        = string
  default     = null
}

variable "cloudfront_price_class" {
  description = "CloudFront price class."
  type        = string
  default     = "PriceClass_100"
}

# --- Network --------------------------------------------------------------------------

variable "vpc_cidr" {
  type    = string
  default = "10.40.0.0/16"
}

variable "az_count" {
  description = "Number of availability zones to spread subnets across."
  type        = number
  default     = 2
}

variable "single_nat_gateway" {
  description = "One shared NAT gateway (cheaper) instead of one per availability zone (more resilient)."
  type        = bool
  default     = true
}

# --- Database -------------------------------------------------------------------------

variable "db_engine_version" {
  description = "Aurora PostgreSQL version. Scaling to 0 ACUs needs 16.3 or later on the 16 line."
  type        = string
  default     = "16.6"
}

variable "db_min_capacity" {
  description = "Minimum Aurora Serverless v2 capacity in ACUs. 0 pauses the database when idle."
  type        = number
  default     = 0
}

variable "db_max_capacity" {
  type    = number
  default = 4
}

variable "db_seconds_until_auto_pause" {
  description = "Idle time before the database pauses, when db_min_capacity is 0."
  type        = number
  default     = 900
}

variable "deletion_protection" {
  description = "Protect the database and buckets from deletion."
  type        = bool
  default     = true
}

# --- App ------------------------------------------------------------------------------

variable "app_image_tag" {
  description = "Image tag for the first deployment. Later deployments are made by CI and ignored here."
  type        = string
  default     = "latest"
}

variable "web_cpu" {
  type    = number
  default = 1024
}

variable "web_memory" {
  type    = number
  default = 2048
}

variable "web_min_count" {
  type    = number
  default = 1
}

variable "web_max_count" {
  type    = number
  default = 4
}

variable "worker_cpu" {
  type    = number
  default = 512
}

variable "worker_memory" {
  type    = number
  default = 1024
}

variable "log_retention_days" {
  type    = number
  default = 30
}

# --- CI -------------------------------------------------------------------------------

variable "github_repository" {
  description = "GitHub repository (owner/name) allowed to deploy. Null skips the deploy role."
  type        = string
  default     = null
}

variable "github_deploy_ref" {
  description = "Git ref allowed to deploy."
  type        = string
  default     = "refs/heads/main"
}

variable "create_github_oidc_provider" {
  description = "Create the GitHub Actions OIDC provider. Set false if the AWS account already has one."
  type        = bool
  default     = true
}

variable "tags" {
  type    = map(string)
  default = {}
}

variable "require_email_verification" {
  description = <<-EOT
    Make people confirm their email address before they can sign in. Takes effect only
    with a domain_name, since SES sends the emails. A new SES account is in the sandbox
    and only delivers to verified addresses until AWS grants production access, so
    request that before opening sign-up to everyone.
  EOT
  type        = bool
  default     = true
}
