
resource "aws_cloudwatch_log_group" "backend" {
  name              = "/aws/lambda/${var.project_name}-backend"
  retention_in_days = 7
}

data "archive_file" "backend" {
  type = "zip"

  source_dir = "${path.module}/../../backend/dist"

  output_path = "${path.module}/backend.zip"
}

resource "aws_lambda_function" "backend" {
  function_name = "${var.project_name}-backend"

  role    = aws_iam_role.backend.arn
  runtime = "nodejs22.x"
  handler = "index.handler"

  filename         = data.archive_file.backend.output_path
  source_code_hash = data.archive_file.backend.output_base64sha256

  memory_size = 128
  timeout     = 10

  environment {
    variables = {
      TASKS_TABLE           = aws_dynamodb_table.tasks.name
      DOCUMENTS_TABLE       = aws_dynamodb_table.documents.name
      DOCUMENTS_BUCKET      = aws_s3_bucket.documents.bucket
      ANALYTICS_SECRET_NAME = aws_secretsmanager_secret.analytics.name
    }
  }

  depends_on = [
    aws_iam_role_policy.dynamodb,
    aws_iam_role_policy.logging,
    aws_iam_role_policy.backend_documents,
    aws_iam_role_policy.backend_storage,
    aws_iam_role_policy.backend_secrets,
    aws_cloudwatch_log_group.backend
  ]
}
