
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
