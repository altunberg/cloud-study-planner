
data "azuread_client_config" "current" {}

resource "random_uuid" "api_scope" {}

resource "azuread_application" "api" {
  display_name     = "study-planner-api"
  sign_in_audience = "AzureADMyOrg"

  owners = [
    data.azuread_client_config.current.object_id
  ]

  api {
    requested_access_token_version = 2

    oauth2_permission_scope {
      id      = random_uuid.api_scope.result
      enabled = true
      type    = "User"
      value   = "access_as_user"

      admin_consent_display_name = "Access Study Planner API"
      admin_consent_description  = "Allows access to Study Planner API"

      user_consent_display_name = "Access your study data"
      user_consent_description  = "Allows access to your study tasks and documents"
    }
  }
  lifecycle {
    ignore_changes = [
      identifier_uris
    ]
  }
}

resource "azuread_application_identifier_uri" "api" {
  application_id = azuread_application.api.id
  identifier_uri = "api://${azuread_application.api.client_id}"
}

resource "azuread_application" "frontend" {
  display_name     = "study-planner-frontend"
  sign_in_audience = "AzureADMyOrg"

  owners = [
    data.azuread_client_config.current.object_id
  ]


  single_page_application {
    redirect_uris = [
      "http://localhost:5173/",
      "https://${azurerm_static_web_app.frontend.default_host_name}/"
    ]
  }

  required_resource_access {
    resource_app_id = azuread_application.api.client_id

    resource_access {
      id   = random_uuid.api_scope.result
      type = "Scope"
    }
  }
}

resource "azuread_service_principal" "api" {
  client_id = azuread_application.api.client_id
}

resource "azuread_service_principal" "frontend" {
  client_id = azuread_application.frontend.client_id
}
