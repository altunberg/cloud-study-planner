
locals {
  state_bucket_arn = "arn:aws:s3:::cloud-study-planner-tfstate-163543822001"

  aws_state_arn = "${local.state_bucket_arn}/aws/terraform.tfstate"

  azure_state_arn = "${local.state_bucket_arn}/azure/terraform.tfstate"
}

resource "aws_iam_role_policy" "github_deploy_state" {
  name = "terraform-state-access"
  role = aws_iam_role.github_deploy.id

  policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      {
        Sid    = "ListStateBucket"
        Effect = "Allow"

        Action = [
          "s3:ListBucket"
        ]

        Resource = local.state_bucket_arn

        Condition = {
          StringLike = {
            "s3:prefix" = [
              "aws/*",
              "azure/*"
            ]
          }
        }
      },
      {
        Sid    = "ReadWriteApplicationState"
        Effect = "Allow"

        Action = [
          "s3:GetObject",
          "s3:PutObject"
        ]

        Resource = [
          local.aws_state_arn,
          local.azure_state_arn
        ]
      },
      {
        Sid    = "ManageStateLocks"
        Effect = "Allow"

        Action = [
          "s3:GetObject",
          "s3:PutObject",
          "s3:DeleteObject"
        ]

        Resource = [
          "${local.aws_state_arn}.tflock",
          "${local.azure_state_arn}.tflock"
        ]
      }
    ]
  })
}

resource "aws_iam_role_policy" "github_deploy_lambda" {
  name = "application-lambda-deployment"
  role = aws_iam_role.github_deploy.id

  policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      {
        Sid    = "ManageApplicationLambdaCode"
        Effect = "Allow"

        Action = [
          "lambda:GetFunction",
          "lambda:GetFunctionConfiguration",
          "lambda:GetPolicy",
          "lambda:ListTags",
          "lambda:UpdateFunctionCode"
        ]

        Resource = [
          "arn:aws:lambda:eu-north-1:163543822001:function:cloud-study-planner-backend",
          "arn:aws:lambda:eu-north-1:163543822001:function:cloud-study-planner-processor"
        ]
      }
    ]
  })
}
