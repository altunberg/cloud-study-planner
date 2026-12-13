
resource "aws_iam_role" "github_plan" {
  name                 = "cloud-study-planner-github-plan"
  max_session_duration = 3600

  assume_role_policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      {
        Effect = "Allow"

        Principal = {
          Federated = aws_iam_openid_connect_provider.github.arn
        }

        Action = "sts:AssumeRoleWithWebIdentity"

        Condition = {
          StringEquals = {
            "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"

            "token.actions.githubusercontent.com:sub" = "repo:altunberg@146572085/cloud-study-planner@1483556875:ref:refs/heads/main"
          }
        }
      }
    ]
  })
}

resource "aws_iam_role" "github_deploy" {
  name                 = "cloud-study-planner-github-deploy"
  max_session_duration = 3600

  assume_role_policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      {
        Effect = "Allow"

        Principal = {
          Federated = aws_iam_openid_connect_provider.github.arn
        }

        Action = "sts:AssumeRoleWithWebIdentity"

        Condition = {
          StringEquals = {
            "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"

            "token.actions.githubusercontent.com:sub" = "repo:altunberg@146572085/cloud-study-planner@1483556875:ref:refs/heads/main"
          }
        }
      }
    ]
  })
}
