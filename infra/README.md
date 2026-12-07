# Infrastructure

Everything lms-kit needs on AWS, as OpenTofu (Terraform-compatible) code.

```
envs/staging, envs/production   one root configuration per environment
modules/lms-kit                 the whole stack, split by concern
scripts/deploy.sh               rolls a new image out to ECS (used by CI)
```

## What gets created

| File | Resources |
| --- | --- |
| `network.tf` | VPC across two zones, public and private subnets, NAT gateway(s), free S3 gateway endpoint, security groups |
| `database.tf` | Aurora Serverless v2 PostgreSQL. Staging pauses when idle; production keeps a minimum of 0.5 ACU |
| `storage.tf` | Private S3 buckets for uploads and converted video. The uploads bucket accepts direct browser uploads from the app |
| `video.tf` | MediaConvert queue and role; EventBridge rules that send MediaConvert and Transcribe job results to an SQS queue |
| `edge.tf` | One CloudFront distribution: the app through a VPC origin to an internal load balancer, and `/video/*` from S3 behind signed cookies. Optional custom domain with ACM and Route 53 |
| `app.tf` | ECR, ECS cluster, and two Fargate (ARM64) services from one image: `web` behind the load balancer, and a single `worker` that applies migrations and runs Payload's job queue |
| `secrets.tf` | Generated secrets (database URL, Payload secret, cookie password, CloudFront signing key) and an empty secret for the WorkOS keys |
| `email.tf` | SES domain identity with DKIM, when a domain is configured |
| `ci.tf` | A GitHub Actions role (OIDC, no stored keys) that can push images and roll the services, and nothing else |

The app and its video share one CloudFront host, so video signed cookies work on the default `*.cloudfront.net` domain as well as a custom one.

## First deployment

You need OpenTofu 1.10+ (or Terraform 1.10+), the AWS CLI signed in to the target account, and Docker.

1. **State bucket.** Create a private, versioned S3 bucket for state once per account:

   ```bash
   aws s3api create-bucket --bucket <state-bucket> --region us-east-1
   aws s3api put-bucket-versioning --bucket <state-bucket> --versioning-configuration Status=Enabled
   ```

   The state holds the generated secrets, so keep this bucket private.

2. **Configure and apply.**

   ```bash
   cd infra/envs/staging
   cp backend.hcl.example backend.hcl            # set the bucket name
   cp terraform.tfvars.example terraform.tfvars  # region, optional domain
   tofu init -backend-config=backend.hcl
   tofu apply
   ```

   The ECS services start with no image to run yet; that is expected until step 4.

3. **WorkOS keys.** Put them in the secret named by the `workos_secret_name` output, so they never enter the state:

   ```bash
   aws secretsmanager put-secret-value --secret-id lms-kit-staging/workos \
     --secret-string '{"WORKOS_CLIENT_ID":"client_...","WORKOS_API_KEY":"sk_..."}'
   ```

   In the WorkOS dashboard, add the `workos_redirect_uri` output as a redirect URI, `app_url/sign-in` as the initiate login URI, and `app_url` as the sign-out redirect.

4. **Deploy the app.** Set these GitHub repository variables from the outputs, then run the Deploy workflow (it also runs on every push to `main`):

   | Variable | Value |
   | --- | --- |
   | `AWS_DEPLOY_ROLE_ARN` | `github_deploy_role_arn` |
   | `AWS_REGION` | the region |
   | `ECR_REPOSITORY_URL` | `ecr_repository_url` |
   | `ECS_CLUSTER` | `ecs_cluster_name` |
   | `ECS_TASK_FAMILY_PREFIX` | `lms-kit-staging` |

   The deploy updates the worker first, which applies database migrations on startup, then the web service.

## Day to day

- **Infrastructure changes:** edit the module, `tofu plan`, `tofu apply`. Services ignore task definition changes made by deploys, so applying never rolls back the running image. A change to environment variables or secrets takes effect at the next deploy.
- **App changes:** merge to `main`.
- **A shell in a running task:** `aws ecs execute-command --cluster lms-kit-staging --task <id> --container app --interactive --command sh`

## Costs to know about

Even with no traffic, the load balancer, NAT gateway(s), CloudFront, and the always-on Fargate tasks cost money; expect a few tens of dollars a month for staging. Staging's database pauses when idle (the first request afterwards waits while it resumes). Video conversion is billed per output minute by MediaConvert; streaming is billed as CloudFront data transfer.

New AWS accounts start SES in the sandbox: email only reaches verified addresses until you request production access.
