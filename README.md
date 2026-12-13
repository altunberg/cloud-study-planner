# Cloud Study Planner

[Watch the demo](https://youtu.be/iNJPyiQ9Jhg) · [Open the app](https://calm-cliff-042126f0f.3.azurestaticapps.net/) · [Deployment guide](docs/deployment.md)

Cloud Study Planner was developed for the Cloud Computing course at Akdeniz University. Students can organize coursework, track completed tasks and keep study materials in one place.

Access is restricted to accounts in the configured Microsoft Entra tenant. Once signed in, students can create, edit, complete and delete tasks, filter them by status and track progress. PDF, PNG and JPEG files up to 5 MiB can be uploaded, downloaded and deleted.

## Architecture Diagram

```mermaid
flowchart LR
  User["Student"] --> Browser["Browser · React SPA + MSAL"]
  subgraph Azure["Microsoft Azure"]
    SWA["Static Web Apps Free · East US 2"]
    Entra["Microsoft Entra ID · SPA and API registrations"]
  end
  subgraph AWS["AWS · Stockholm"]
    API["API Gateway HTTP API"]
    JWT["JWT authorizer · issuer, audience and scope"]
    Backend["API Lambda · Node.js 22"]
    Tasks[("DynamoDB · tasks")]
    Docs[("DynamoDB · documents")]
    S3[("Private S3 · documents")]
    Processor["Document processor Lambda · Node.js 22"]
    Secret["Secrets Manager · GA4 credential"]
    Logs["CloudWatch Logs"]
    API --> JWT --> Backend
    Backend --> Tasks
    Backend --> Docs
    Backend -->|"Signs upload and attachment download"| S3
    S3 -->|"ObjectCreated notification"| Processor
    Processor -->|"Updates processing status"| Docs
    Processor -->|"Reads metadata and signature sample"| S3
    Backend -->|"Runtime GetSecretValue"| Secret
    Backend --> Logs
    Processor --> Logs
  end
  GA["Google Analytics 4"]
  SWA -->|"Serves SPA over HTTPS"| Browser
  Browser <-->|"MSAL sign-in and access token"| Entra
  Browser -->|"HTTPS with Bearer JWT"| API
  Browser <-->|"Direct presigned POST and attachment GET"| S3
  Browser -->|"Opt-in browser event"| GA
  Backend -->|"Measurement Protocol events"| GA
```

### Cloud service choices

**Azure Static Web Apps** was chosen because the React frontend builds to static files and the Free plan includes HTTPS. The subscription restricted new deployments in West Europe, so the site was deployed in East US 2. The resource group remains in West Europe.

**AWS API Gateway and Lambda** handle requests without a dedicated server. Tasks and document records are stored in DynamoDB and grouped by user ID. Files are uploaded directly to a private S3 bucket so the API does not need to transfer file contents.

### File uploads

1. An access token is obtained through MSAL. API Gateway validates the issuer, audience, expiration and `access_as_user` scope. The owner is identified by the tenant and object IDs in the token.
2. A document record is created and a signed S3 form is issued for five minutes. The form specifies the object key, file size and content type.
3. An S3 `ObjectCreated` event triggers a separate Lambda function. The file metadata and header are checked, the result is logged in CloudWatch and the status is updated in DynamoDB.
4. The browser checks the status for up to two minutes. Once the file is `READY`, a five-minute download link can be requested by its owner.

File header checks cannot detect malware. A signed form can be reused until it expires. One possible improvement is to bind each download to the exact S3 object version that passed validation.

## Analytics

With the user's consent, `document_upload_completed` is sent from the browser when S3 accepts the file. Processing may still be underway at that point. The browser preference can be changed in the footer.

The API reports `task_created` and `task_completed` separately through GA4 Measurement Protocol. The credential is retrieved from AWS Secrets Manager at runtime and cached for five minutes. Synthetic client IDs are used for these events, so the counts represent actions and cannot identify individual students.

### GA4 Realtime verification

On December 13, 2026, one `document_upload_completed` event was recorded after an upload on the deployed site. The [GA4 Realtime screenshot](docs/evidence/ga4-realtime.png) also shows both task events.

## Deployment

The [deployment guide](docs/deployment.md) covers prerequisites, account settings, the first deployment and rollback. Before provisioning a new environment, budget alerts should be configured and the account, tenant and resource identifiers updated for that environment.

| Order | Terraform directory | What it creates |
| --- | --- | --- |
| 1 | [bootstrap](infra/bootstrap) | Private, encrypted and versioned S3 bucket for state |
| 2 | [azure](infra/azure) | Resource group, static site, Entra registrations, API scope and service principals |
| 3 | [aws](infra/aws) | API, Lambda functions, IAM roles, tables, document bucket, event notification, logs and secret container |
| 4 | [cicd](infra/cicd) | GitHub OIDC trust, AWS Plan and Deploy roles, Azure federation and resource group permissions |

Each directory has its own state key and lock file in S3. Azure state can contain the deployment credential, so the AWS plan and deployment jobs have no access to that state.

### Manual configuration exceptions

- Monthly USD 5 alerts were configured in both billing consoles before provisioning.
- The bootstrap stack was initialized locally. Its state was then migrated to the S3 bucket created by Terraform.
- The GA4 property and web stream were configured in Google Analytics with Enhanced Measurement disabled. The Measurement Protocol credential was entered directly in Secrets Manager to keep it out of Terraform state.
- User accounts and consent are managed in the existing Entra tenant. Repository access and Actions settings are managed in GitHub.
- The infrastructure was initially provisioned with Terraform, and the first frontend build was published manually. Changes to Azure infrastructure, bootstrap resources, CI/CD permissions and AWS infrastructure outside the release workflow are applied separately through Terraform.

## CI/CD Pipeline

```mermaid
flowchart TD
  PR["Pull request"] --> Checks["Frontend and backend checks"]
  PR --> Validate["Terraform fmt and validate · all four directories"]
  PR --> Review["Owner reviews the exact commit"]
  Review --> Plan["AWS Terraform plan via OIDC"]
  Checks --> Merge["Merge to main"]
  Validate --> Merge
  Plan --> Merge
  Merge --> Deploy["AWS plan and guarded apply"]
  Deploy --> Azure["Publish frontend to Azure Static Web Apps"]
  Azure --> Test["Check site, API authentication and CORS"]
```

Frontend, backend and Terraform validation checks run automatically on pull requests. After review, the AWS plan is requested by the repository owner with `/terraform-plan <commit SHA>`. The workflow runs from `main` and verifies that the reviewed commit still matches the pull request. Automatic checks on contributor code run without cloud credentials.

On merge, the deployment workflow allows code updates to the two existing Lambda functions. It then signs in to Azure through OIDC, retrieves the deployment token and publishes the frontend. [Deployment safeguards](docs/deployment.md#reviewed-pr-plan-and-production-deployment)

The release in the video is [PR #5](https://github.com/altunberg/cloud-study-planner/pull/5). Its [AWS plan](https://github.com/altunberg/cloud-study-planner/actions/runs/49119084810), [OIDC check](https://github.com/altunberg/cloud-study-planner/actions/runs/49119201747) and [deployment](https://github.com/altunberg/cloud-study-planner/actions/runs/49119201736) are available in GitHub Actions.

## Local development

Node.js 24 and npm are required. Local settings are read from `frontend/.env.local`. A template is provided in `frontend/.env.example`. The Entra tenant, SPA client, API scope and deployed API URL must be set. Browser analytics settings can be left blank. The local redirect URI and allowed origin are covered in the [setup guide](docs/deployment.md).

```sh
cd frontend
npm ci
npm run dev
```

The frontend runs at [localhost:5173](http://localhost:5173/) and calls the deployed API.

| Working directory | Checks |
| --- | --- |
| `frontend` | `npm ci && npm run lint && npm test && npm run build` |
| `backend` | `npm ci && npm run typecheck && npm test && npm run build` |
| Repository root | `terraform fmt -check -recursive infra` |
| Each Terraform directory in a fresh checkout | `terraform init -backend=false -lockfile=readonly && terraform validate` |
| Repository root | `python -m unittest discover -s .github/scripts -p "test_*.py"` |

## Estimated and Actual Cloud Costs

The estimated monthly cost is **USD 1.67** before credits and free allowances, or **USD 0.41** with the allowances in the [cost breakdown](docs/costs.md). The assignment limit is USD 30 for the entire project.

| Account report, December 1–13, 2026 | Reported cost |
| --- | --- |
| [AWS Cost Explorer screenshot](docs/evidence/aws-cost-explorer.png) | A rounded total of -$0.00 across 10 services. The view does not separate gross charges from credits. |
| [Azure Cost Analysis screenshot](docs/evidence/azure-cost-analysis.png) | No cost reported for the period. |
| [Azure billing summary](docs/costs.md#azure-billing-summary) | $0.00 due, $200.00 remaining credit and $0.00 used. |

The two accounts showed **USD 0.00 combined net cost** as of December 13. These figures cover the accounts as a whole and may change as charges arrive. Once the demo environment is no longer needed, the resources should be removed with `terraform destroy` and both accounts checked for delayed charges.

## Team Contributions

This project was completed individually by **Amed Altun**. The work included frontend and backend development, AWS and Azure infrastructure, authentication, analytics, CI/CD, testing, documentation and the demo recording.

## Demo Video

[Watch the demo on YouTube](https://youtu.be/iNJPyiQ9Jhg)
