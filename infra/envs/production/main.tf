terraform {
  required_version = ">= 1.10"

  # Configured with backend.hcl (see backend.hcl.example and infra/README.md).
  backend "s3" {}

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = var.region

  default_tags {
    tags = {
      Project     = "lms-kit"
      Environment = "production"
      ManagedBy   = "opentofu"
    }
  }
}

# CloudFront certificates must live in us-east-1.
provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"

  default_tags {
    tags = {
      Project     = "lms-kit"
      Environment = "production"
      ManagedBy   = "opentofu"
    }
  }
}

module "lms_kit" {
  source = "../../modules/lms-kit"

  providers = {
    aws           = aws
    aws.us_east_1 = aws.us_east_1
  }

  environment       = "production"
  domain_name       = var.domain_name
  route53_zone_id   = var.route53_zone_id
  github_repository = var.github_repository

  create_github_oidc_provider = var.create_github_oidc_provider

  # Production: a NAT gateway per zone, a database that never pauses, and deletion protection.
  single_nat_gateway  = false
  db_min_capacity     = 0.5
  deletion_protection = true
  web_min_count       = 2
}

variable "region" {
  type    = string
  default = "us-east-1"
}

variable "domain_name" {
  type    = string
  default = null
}

variable "route53_zone_id" {
  type    = string
  default = null
}

variable "github_repository" {
  type    = string
  default = "gitethanwoo/lms-kit"
}

variable "create_github_oidc_provider" {
  description = "Set false in an account that already has the GitHub Actions OIDC provider."
  type        = bool
  default     = true
}

output "lms_kit" {
  value = module.lms_kit
}
