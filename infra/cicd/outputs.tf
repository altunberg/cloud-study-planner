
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

output "azure_github_client_id" {
  description = "Azure GitHub Actions application client ID"
  value       = azuread_application.github.client_id
}

output "azure_github_principal_id" {
  description = "Azure GitHub Actions service principal object ID"
  value       = azuread_service_principal.github.object_id
}

output "azure_github_tenant_id" {
  description = "Azure tenant ID"
  value       = data.azuread_client_config.current.tenant_id
}

output "azure_subscription_id" {
  description = "Azure subscription ID"
  value       = "77ca67ff-5bbb-48cf-993e-a3d71266c12e"
}
