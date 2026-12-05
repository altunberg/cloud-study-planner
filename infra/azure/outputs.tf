
output "tenant_id" {
  value = data.azuread_client_config.current.tenant_id
}

output "frontend_client_id" {
  value = azuread_application.frontend.client_id
}

output "api_client_id" {
  value = azuread_application.api.client_id
}

output "api_scope" {
  value = "api://${azuread_application.api.client_id}/access_as_user"
}


output "frontend_url" {
  description = "Azure frontend public URL"
  value       = "https://${azurerm_static_web_app.frontend.default_host_name}"
}

output "static_web_app_name" {
  description = "Azure Static Web App name"
  value       = azurerm_static_web_app.frontend.name
}

output "resource_group_name" {
  description = "Azure resource group name"
  value       = azurerm_resource_group.frontend.name
}
