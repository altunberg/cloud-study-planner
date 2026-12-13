
resource "aws_apigatewayv2_api" "backend" {
  name          = "${var.project_name}-api"
  protocol_type = "HTTP"

  cors_configuration {
    allow_origins = var.allowed_origins

    allow_methods = [
      "GET",
      "POST",
      "PUT",
      "DELETE",
      "OPTIONS"
    ]

    allow_headers = [
      "Authorization",
      "Content-Type"
    ]

    max_age = 3600
  }
}

resource "aws_apigatewayv2_authorizer" "entra" {
  api_id          = aws_apigatewayv2_api.backend.id
  name            = "MicrosoftEntraID"
  authorizer_type = "JWT"

  identity_sources = [
    "$request.header.Authorization"
  ]

  jwt_configuration {
    audience = [
      var.entra_api_client_id
    ]

    issuer = "https://login.microsoftonline.com/${var.entra_tenant_id}/v2.0"
  }
}

resource "aws_apigatewayv2_integration" "backend" {
  api_id = aws_apigatewayv2_api.backend.id

  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.backend.invoke_arn
  integration_method     = "POST"
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "tasks" {
  for_each = toset([
    "GET /tasks",
    "POST /tasks",
    "PUT /tasks/{id}",
    "DELETE /tasks/{id}",
    "GET /documents",
    "POST /documents/upload",
    "GET /documents/{id}/download",
    "DELETE /documents/{id}"
  ])

  api_id    = aws_apigatewayv2_api.backend.id
  route_key = each.value

  target = "integrations/${aws_apigatewayv2_integration.backend.id}"

  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.entra.id

  authorization_scopes = [
    "access_as_user"
  ]
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.backend.id
  name        = "$default"
  auto_deploy = true

  default_route_settings {
    throttling_burst_limit = 10
    throttling_rate_limit  = 5
  }
}

resource "aws_lambda_permission" "api_gateway" {
  statement_id  = "AllowAPIGatewayInvocation"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.backend.function_name

  principal  = "apigateway.amazonaws.com"
  source_arn = "${aws_apigatewayv2_api.backend.execution_arn}/*/*"
}
