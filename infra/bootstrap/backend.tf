
terraform {
  backend "s3" {
    bucket       = "cloud-study-planner-tfstate-163543822001"
    key          = "bootstrap/terraform.tfstate"
    region       = "eu-north-1"
    encrypt      = true
    use_lockfile = true
  }
}
