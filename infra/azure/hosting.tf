
resource "azurerm_resource_group" "frontend" {
  name     = "cloud-study-planner-rg"
  location = "West Europe"

  tags = {
    Project     = "cloud-study-planner"
    Environment = "development"
    ManagedBy   = "Terraform"
  }
}

resource "azurerm_static_web_app" "frontend" {
  name                = "cloud-study-planner-web"
  resource_group_name = azurerm_resource_group.frontend.name
  location            = "East US 2"

  sku_tier = "Free"
  sku_size = "Free"

  tags = {
    Project     = "cloud-study-planner"
    Environment = "development"
    ManagedBy   = "Terraform"
  }
}
