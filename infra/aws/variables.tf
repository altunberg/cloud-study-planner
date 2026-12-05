
variable "aws_region" {
  type    = string
  default = "eu-north-1"
}

variable "project_name" {
  type    = string
  default = "cloud-study-planner"
}

variable "entra_tenant_id" {
  type    = string
  default = "548ab279-f9be-4766-bbbb-5dc1935829c3"
}

variable "entra_api_client_id" {
  type    = string
  default = "e177539d-c6a2-43e3-b6d2-fbe0c45220ef"
}


variable "allowed_origins" {
  description = "Allowed frontend origins"
  type        = list(string)

  default = [
    "http://localhost:5173",
    "https://calm-cliff-042126f0f.3.azurestaticapps.net"
  ]
}

