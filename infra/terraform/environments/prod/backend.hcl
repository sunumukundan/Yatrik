bucket         = "yatrik-terraform-state-prod"
key            = "prod/terraform.tfstate"
region         = "ap-south-1"
dynamodb_table = "yatrik-terraform-locks-prod"
encrypt        = true