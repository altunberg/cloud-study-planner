
# Cloud Study Planner

A multi-cloud study planner application developed for the Cloud Computing course at Akdeniz University.

## Project Overview

Cloud Study Planner helps students manage their study tasks and course documents through a web application.

## Planned Features

- Microsoft Entra ID authentication
- Study task management
- Document and image uploads
- Automated file processing
- User-specific data management
- Google Analytics integration

## Planned Cloud Architecture

### Microsoft Azure

- Azure Static Web Apps
- Microsoft Entra ID

### Amazon Web Services (AWS)

- API Gateway
- AWS Lambda
- Amazon DynamoDB
- Amazon S3
- AWS Secrets Manager
- Amazon CloudWatch

## Infrastructure and DevOps

- Terraform
- Remote Terraform State
- GitHub Actions
- OIDC Authentication

## Technology Stack

- React
- TypeScript
- Node.js
- Tailwind CSS

## Project Status

Under development.

## CI/CD Pipeline

The project uses GitHub Actions for automated
validation and production deployment.

- Frontend lint and production build
- Backend type checking and 23 unit tests
- Terraform formatting and validation
- AWS Terraform plan on pull requests
- AWS Terraform apply on the main branch
- Automated Azure Static Web Apps deployment
- AWS and Azure OIDC authentication
- Production availability checks

