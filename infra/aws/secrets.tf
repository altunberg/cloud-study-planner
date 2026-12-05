
resource "aws_secretsmanager_secret" "analytics" {
  name = "${var.project_name}/analytics"

  description = "Google Analytics Measurement Protocol credentials"

  recovery_window_in_days = 7
}

resource "aws_iam_role_policy" "backend_secrets" {
  name = "${var.project_name}-backend-secrets-policy"

  role = aws_iam_role.backend.id

  policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      {
        Effect = "Allow"

        Action = [
          "secretsmanager:GetSecretValue"
        ]

        Resource = aws_secretsmanager_secret.analytics.arn
      }
    ]
  })
}
