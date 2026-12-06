
locals {
  state_bucket_arn = "arn:aws:s3:::cloud-study-planner-tfstate-163543822001"

  aws_state_arn = "${local.state_bucket_arn}/aws/terraform.tfstate"

  azure_state_arn = "${local.state_bucket_arn}/azure/terraform.tfstate"
}

# ==========================================
# DEPLOY ROLE - TERRAFORM STATE
# ==========================================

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

# ==========================================
# DEPLOY ROLE - LAMBDA DEPLOYMENT
# ==========================================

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

# ==========================================
# DEPLOY ROLE - TERRAFORM RESOURCE REFRESH
# ==========================================

resource "aws_iam_role_policy" "github_deploy_refresh" {
  name = "terraform-resource-refresh"
  role = aws_iam_role.github_deploy.id

  policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      {
        Sid    = "ReadApplicationTables"
        Effect = "Allow"

        Action = [
          "dynamodb:DescribeTable",
          "dynamodb:DescribeTimeToLive",
          "dynamodb:DescribeContinuousBackups",
          "dynamodb:ListTagsOfResource"
        ]

        Resource = [
          "arn:aws:dynamodb:eu-north-1:163543822001:table/cloud-study-planner-tasks",
          "arn:aws:dynamodb:eu-north-1:163543822001:table/cloud-study-planner-documents"
        ]
      },
      {
        Sid    = "ReadApplicationBucketConfiguration"
        Effect = "Allow"

        Action = [
          "s3:GetBucket*",
          "s3:GetEncryptionConfiguration",
          "s3:GetLifecycleConfiguration",
          "s3:GetReplicationConfiguration"
        ]

        Resource = "arn:aws:s3:::cloud-study-planner-documents-163543822001"
      },
      {
        Sid    = "ReadApplicationRoles"
        Effect = "Allow"

        Action = [
          "iam:GetRole",
          "iam:GetRolePolicy",
          "iam:ListRolePolicies",
          "iam:ListAttachedRolePolicies",
          "iam:ListRoleTags"
        ]

        Resource = [
          "arn:aws:iam::163543822001:role/cloud-study-planner-backend-role",
          "arn:aws:iam::163543822001:role/cloud-study-planner-processor-role"
        ]
      },
      {
        Sid    = "ReadApplicationApi"
        Effect = "Allow"

        Action = [
          "apigateway:GET"
        ]

        Resource = [
          "arn:aws:apigateway:eu-north-1::/apis/iyuegxbghj",
          "arn:aws:apigateway:eu-north-1::/apis/iyuegxbghj/*"
        ]
      },
      {
        Sid    = "ReadLogGroupConfiguration"
        Effect = "Allow"

        Action = [
          "logs:DescribeLogGroups"
        ]

        Resource = "*"
      },
      {
        Sid    = "ReadLogGroupTags"
        Effect = "Allow"

        Action = [
          "logs:ListTagsForResource",
          "logs:ListTagsLogGroup"
        ]

        Resource = [
          "arn:aws:logs:eu-north-1:163543822001:log-group:/aws/lambda/cloud-study-planner-backend*",
          "arn:aws:logs:eu-north-1:163543822001:log-group:/aws/lambda/cloud-study-planner-processor*"
        ]
      },
      {
        Sid    = "ReadAnalyticsSecretMetadata"
        Effect = "Allow"

        Action = [
          "secretsmanager:DescribeSecret"
        ]

        Resource = "arn:aws:secretsmanager:eu-north-1:163543822001:secret:cloud-study-planner/analytics-*"
      }
    ]
  })
}

# ==========================================
# PLAN ROLE - TERRAFORM STATE
# ==========================================

resource "aws_iam_role_policy" "github_plan_state" {
  name = "terraform-plan-state-access"
  role = aws_iam_role.github_plan.id

  policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      {
        Effect = "Allow"

        Action = [
          "s3:ListBucket"
        ]

        Resource = local.state_bucket_arn

        Condition = {
          StringLike = {
            "s3:prefix" = [
              "aws/*"
            ]
          }
        }
      },
      {
        Effect = "Allow"

        Action = [
          "s3:GetObject"
        ]

        Resource = local.aws_state_arn
      },
      {
        Effect = "Allow"

        Action = [
          "s3:GetObject",
          "s3:PutObject",
          "s3:DeleteObject"
        ]

        Resource = "${local.aws_state_arn}.tflock"
      }
    ]
  })
}

# ==========================================
# PLAN ROLE - RESOURCE REFRESH
# ==========================================

resource "aws_iam_role_policy" "github_plan_refresh" {
  name   = "terraform-plan-resource-refresh"
  role   = aws_iam_role.github_plan.id
  policy = aws_iam_role_policy.github_deploy_refresh.policy
}

# ==========================================
# PLAN ROLE - LAMBDA READ
# ==========================================

resource "aws_iam_role_policy" "github_plan_lambda" {
  name = "terraform-plan-lambda-read"
  role = aws_iam_role.github_plan.id

  policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      {
        Effect = "Allow"

        Action = [
          "lambda:GetFunction",
          "lambda:GetFunctionConfiguration",
          "lambda:GetPolicy",
          "lambda:ListTags"
        ]

        Resource = [
          "arn:aws:lambda:eu-north-1:163543822001:function:cloud-study-planner-backend",
          "arn:aws:lambda:eu-north-1:163543822001:function:cloud-study-planner-processor"
        ]
      }
    ]
  })
}

# ==========================================
# ADDITIONAL REFRESH PERMISSIONS
# ==========================================

locals {
  additional_refresh_policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      {
        Sid    = "ReadLambdaVersions"
        Effect = "Allow"

        Action = [
          "lambda:ListVersionsByFunction",
          "lambda:GetFunctionCodeSigningConfig"
        ]

        Resource = [
          "arn:aws:lambda:eu-north-1:163543822001:function:cloud-study-planner-backend",
          "arn:aws:lambda:eu-north-1:163543822001:function:cloud-study-planner-processor"
        ]
      },
      {
        Sid    = "ReadAnalyticsSecretPolicy"
        Effect = "Allow"

        Action = [
          "secretsmanager:GetResourcePolicy"
        ]

        Resource = "arn:aws:secretsmanager:eu-north-1:163543822001:secret:cloud-study-planner/analytics-*"
      },
      {
        Sid    = "VerifyDocumentBucket"
        Effect = "Allow"

        Action = [
          "s3:ListBucket",
          "s3:GetBucketLocation",
          "s3:GetBucketTagging",
          "s3:ListTagsForResource"
        ]

        Resource = "arn:aws:s3:::cloud-study-planner-documents-163543822001"
      }
    ]
  })
}

resource "aws_iam_role_policy" "github_deploy_additional_refresh" {
  name   = "terraform-additional-refresh"
  role   = aws_iam_role.github_deploy.id
  policy = local.additional_refresh_policy
}

resource "aws_iam_role_policy" "github_plan_additional_refresh" {
  name   = "terraform-additional-refresh"
  role   = aws_iam_role.github_plan.id
  policy = local.additional_refresh_policy
}
