
resource "aws_cloudwatch_log_group" "processor" {
  name              = "/aws/lambda/${var.project_name}-processor"
  retention_in_days = 7
}

resource "aws_iam_role" "processor" {
  name = "${var.project_name}-processor-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      {
        Effect = "Allow"

        Principal = {
          Service = "lambda.amazonaws.com"
        }

        Action = "sts:AssumeRole"
      }
    ]
  })
}

resource "aws_iam_role_policy" "processor" {
  name = "${var.project_name}-processor-policy"
  role = aws_iam_role.processor.id

  policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      {
        Effect = "Allow"

        Action = [
          "s3:GetObject"
        ]

        Resource = "${aws_s3_bucket.documents.arn}/documents/*"
      },
      {
        Effect = "Allow"

        Action = [
          "dynamodb:GetItem",
          "dynamodb:UpdateItem"
        ]

        Resource = aws_dynamodb_table.documents.arn
      },
      {
        Effect = "Allow"

        Action = [
          "logs:CreateLogStream",
          "logs:PutLogEvents"
        ]

        Resource = "${aws_cloudwatch_log_group.processor.arn}:*"
      }
    ]
  })
}

data "archive_file" "processor" {
  type = "zip"

  source_dir = "${path.module}/../../backend/dist-processor"

  output_path = "${path.module}/processor.zip"
}

resource "aws_lambda_function" "processor" {
  function_name = "${var.project_name}-processor"

  role    = aws_iam_role.processor.arn
  runtime = "nodejs22.x"
  handler = "index.handler"

  filename         = data.archive_file.processor.output_path
  source_code_hash = data.archive_file.processor.output_base64sha256

  memory_size = 128
  timeout     = 30

  environment {
    variables = {
      DOCUMENTS_TABLE  = aws_dynamodb_table.documents.name
      DOCUMENTS_BUCKET = aws_s3_bucket.documents.bucket
    }
  }

  depends_on = [
    aws_iam_role_policy.processor,
    aws_cloudwatch_log_group.processor
  ]
}

resource "aws_lambda_permission" "s3_processor" {
  statement_id = "AllowS3Invocation"

  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.processor.function_name

  principal      = "s3.amazonaws.com"
  source_arn     = aws_s3_bucket.documents.arn
  source_account = data.aws_caller_identity.storage.account_id
}

resource "aws_s3_bucket_notification" "documents" {
  bucket = aws_s3_bucket.documents.id

  lambda_function {
    lambda_function_arn = aws_lambda_function.processor.arn

    events = [
      "s3:ObjectCreated:*"
    ]

    filter_prefix = "documents/"
  }

  depends_on = [
    aws_lambda_permission.s3_processor
  ]
}
