
data "azuread_client_config" "current" {}

resource "azuread_application" "github" {
  display_name     = "cloud-study-planner-github"
  sign_in_audience = "AzureADMyOrg"

  owners = [
    data.azuread_client_config.current.object_id
  ]
}

resource "azuread_service_principal" "github" {
  client_id = azuread_application.github.client_id

  owners = [
    data.azuread_client_config.current.object_id
  ]
}

resource "azuread_application_federated_identity_credential" "github_main" {
  application_id = azuread_application.github.id

  display_name = "github-main"

  description = "GitHub Actions production deployment"

  audiences = [
    "api://AzureADTokenExchange"
  ]

  issuer = "https://token.actions.githubusercontent.com"

  subject = "repo:altunberg@146572085/cloud-study-planner@1483556875:ref:refs/heads/main"
}
