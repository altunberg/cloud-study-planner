
data "azurerm_resource_group" "application" {
  name = "cloud-study-planner-rg"
}

resource "azurerm_role_assignment" "github_deploy" {
  scope                = data.azurerm_resource_group.application.id
  role_definition_name = "Contributor"
  principal_id         = azuread_service_principal.github.object_id
  principal_type       = "ServicePrincipal"
}
