
terraform {
  required_version = ">= 1.10.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }

    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }

    azuread = {
      source  = "hashicorp/azuread"
      version = "~> 3.0"
    }
  }
}

provider "aws" {
  region = "eu-north-1"

  default_tags {
    tags = {
      Project     = "cloud-study-planner"
      Environment = "development"
      ManagedBy   = "Terraform"
    }
  }
}

provider "azurerm" {
  features {}

  subscription_id = "77ca67ff-5bbb-48cf-993e-a3d71266c12e"
}

provider "azuread" {
  tenant_id = "548ab279-f9be-4766-bbbb-5dc1935829c3"
}
