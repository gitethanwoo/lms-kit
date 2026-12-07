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
      Environment = "staging"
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
      Environment = "staging"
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

  environment       = "staging"
  domain_name       = var.domain_name
  route53_zone_id   = var.route53_zone_id
  github_repository = var.github_repository

  create_github_oidc_provider = var.create_github_oidc_provider

  # Staging: one NAT gateway, a database that pauses when idle, and nothing protected from deletion.
  single_nat_gateway  = true
  db_min_capacity     = 0
  deletion_protection = false
  web_min_count       = 1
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
