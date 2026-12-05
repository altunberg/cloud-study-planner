
output "github_oidc_provider_arn" {
  description = "GitHub Actions OIDC provider ARN"
  value       = aws_iam_openid_connect_provider.github.arn
}

output "github_plan_role_arn" {
  description = "GitHub Actions Terraform Plan role ARN"
  value       = aws_iam_role.github_plan.arn
}

output "github_deploy_role_arn" {
  description = "GitHub Actions deployment role ARN"
  value       = aws_iam_role.github_deploy.arn
}
