
output "api_url" {
  description = "Backend API endpoint"
  value       = aws_apigatewayv2_api.backend.api_endpoint
}

output "tasks_table_name" {
  description = "DynamoDB tasks table"
  value       = aws_dynamodb_table.tasks.name
}

output "backend_function_name" {
  description = "Backend Lambda function"
  value       = aws_lambda_function.backend.function_name
}

output "aws_region" {
  value = var.aws_region
}


output "documents_bucket_name" {
  description = "Private S3 documents bucket"
  value       = aws_s3_bucket.documents.bucket
}

output "documents_table_name" {
  description = "DynamoDB documents table"
  value       = aws_dynamodb_table.documents.name
}

output "processor_function_name" {
  description = "S3 event processor Lambda"
  value       = aws_lambda_function.processor.function_name
}
output "analytics_secret_name" {
  description = "Analytics secret name"
  value       = aws_secretsmanager_secret.analytics.name
}