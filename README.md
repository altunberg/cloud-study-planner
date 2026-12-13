# Cloud Study Planner

## Project Overview

Cloud Study Planner is a small multi-cloud web application for Akdeniz University's Cloud Computing HW2. Students organize coursework and store study documents. Azure hosts the browser application and identity. AWS hosts the API, data, private file storage and asynchronous file processing.

## Application Features

- Sign in with a Microsoft Entra ID account authorized by the course tenant.
- Create, edit, complete, list and delete study tasks.
- Filter coursework by completion and track overall progress.
- Upload PDF, PNG and JPEG files up to 5 MiB, follow processing status and download READY files.
- Delete a personal study file after confirmation. Existing installations need the [deletion rollout](docs/deployment.md#document-deletion-rollout).
- Choose whether to share the browser's successful-upload event with Google Analytics.

## Live Application

[Open the Azure Static Web App](https://calm-cliff-042126f0f.3.azurestaticapps.net/). Access to tasks and documents requires an authorized tenant account. [PR #3](https://github.com/altunberg/cloud-study-planner/pull/3) deployed browser analytics, file signature checks and the updated pipeline. The production smoke checks confirmed the new frontend bundle, protected API responses and the allowed origin.

## Assignment Requirements and Compliance

| Requirement | Implementation and evidence |
| --- | --- |
| Two connected cloud providers, browser UI, API and database | Azure SWA serves the React SPA. The SPA calls the AWS HTTP API. Task and document records persist in DynamoDB. |
| Event-driven function and private object storage | Direct presigned browser uploads to S3 produce object-created notifications. A separate Lambda validates the object and records the outcome. |
| Entra authentication and API token validation | MSAL obtains a scoped token. API Gateway checks the issuer, audience, validity and delegated scope. |
| Secure secrets | The API Lambda reads its GA4 Measurement Protocol credential from AWS Secrets Manager. The frontend uses a public measurement ID. |
| Frontend GA4 custom event | Verified live on December 13, 2026. [GA4 Realtime](#ga4-realtime-verification) showed one `document_upload_completed` event after an opted-in browser upload. |
| Terraform and remote state | Four Terraform roots use separate keys in the same private, encrypted, versioned S3 bucket. See the documented manual exceptions. |
| PR checks, Terraform plan, merge deployment and OIDC | [PR #3 checks](https://github.com/altunberg/cloud-study-planner/pull/3/checks), the reviewed transition plan, and [the production run](https://github.com/altunberg/cloud-study-planner/actions/runs/49098518703) cover the final release. |
| Budget alerts and USD 30 project limit | Both providers have monthly USD 5 alerts. [Reported net cost](#estimated-and-actual-cloud-costs) through December 13 was USD 0.00 at account level. Final reconciliation remains open. |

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

## Cloud Service Selection and Justification

| Service | Why this project uses it |
| --- | --- |
| Azure Static Web Apps Free | Managed HTTPS and static hosting for Vite output. No dedicated compute or web server. |
| Microsoft Entra ID | Tenant sign-in and delegated access tokens integrate with MSAL and API Gateway JWT validation. |
| API Gateway HTTP API and Lambda | A small managed API with CORS, JWT enforcement and on-demand execution. The S3 processor scales independently. |
| DynamoDB | Small provisioned capacity fits coursework traffic. Composite keys support user isolation and targeted queries. |
| S3 | Direct uploads and downloads avoid sending file bytes through the API. The bucket stays private and publishes object-created notifications. A separate bucket stores Terraform state. |
| AWS Secrets Manager | Scoped runtime retrieval keeps the reporting credential out of code, state configuration, frontend output and plain application settings. |
| CloudWatch Logs | Short-retention logs provide evidence of processing and analytics transport. |
| Google Analytics 4 | The Web stream receives a browser custom event. Measurement Protocol retains the existing backend events. |

The application uses no VM, managed Kubernetes cluster or NAT gateway. Azure hosts the SWA in East US 2 because the subscription rejected new Static Web Apps in West Europe. The resource group remains in West Europe.

## Technology Stack

React, TypeScript, Vite, Tailwind CSS and MSAL on Azure. Node.js 22, TypeScript, esbuild and AWS SDK v3 on AWS. Terraform 1.17.2 and GitHub Actions manage provisioning and deployment. Vitest verifies application behavior.

## Authentication and Authorization

API Gateway checks the tenant-specific Entra v2 issuer and API audience. All application routes require `access_as_user`. The Lambda derives `userId` from authenticated `tid:oid` claims. DynamoDB reads and writes use this partition key. Document download requires a matching owner and `READY` state. Use [the manual verification checklist](docs/deployment.md#production-verification) to test with two authorized demo accounts.

## Private Object Storage

The documents bucket blocks public access, uses SSE-S3 and requires secure transport. An upload authorization fixes the object key, declared MIME type and exact file size for five minutes. Attachment URLs also expire after five minutes. Treat signed forms and URLs as temporary credentials.

## Event-Driven Document Processing

S3 sends `ObjectCreated` events for the `documents/` prefix to a separate Lambda. The processor checks metadata and samples the leading PDF, PNG or JPEG bytes under the metadata ETag before conditionally recording `READY` or `FAILED`. Signature checks cover known file headers. Full-file parsing and malware scanning are outside the project scope. After upload or a manual refresh, the browser watches for two minutes and pauses requests while the tab is hidden.

## Secure Secret Management

Terraform creates the analytics secret container. An authorized operator stages the `measurementId` and `apiSecret` value through the Secrets Manager console. The API Lambda reads the named secret at runtime, caches it for five minutes per execution environment, and handles reporting failures without failing task operations. Show secret metadata during the demo.

## Google Analytics Integration

| Source | Events and data |
| --- | --- |
| Browser Google tag | `document_upload_completed` fires after S3 accepts a successful upload. It carries no application document or account fields. The tag loads only on the configured production origin with an affirmative browser choice. Users can withdraw the browser choice in the footer. |
| Backend Measurement Protocol | `task_created` and `task_completed`. Completion is emitted for an atomic incomplete-to-complete update. Backend reporting is best effort and independent of the browser preference. Synthetic IDs support event counts and have no meaning as unique-user or session counts. |
| Secrets Manager | Runtime credentials are used by the backend sender. `VITE_GA4_MEASUREMENT_ID` and `VITE_GA4_ALLOWED_ORIGIN` are the only analytics settings needed for the browser build. |

### GA4 Realtime verification

On December 13, 2026, the project owner observed **one** `document_upload_completed` event in GA4 Realtime for the production Web stream. This confirms that the browser event reached the report. The event tracks S3 upload acceptance. The processor records `READY` separately. The [GA4 Realtime screenshot](docs/evidence/ga4-realtime.png) also shows one `task_created` and one `task_completed` event in the event count panel on the right.

For a new deployment, turn off Enhanced measurement, then follow the [Realtime verification procedure](docs/deployment.md#ga4-and-secrets-manager). Google HTTP acceptance of a Measurement Protocol request confirms transport. Use GA4 Realtime to verify report ingestion. [Google tag consent](https://developers.google.com/tag-platform/security/guides/consent) · [Measurement Protocol validation](https://developers.google.com/analytics/devguides/collection/protocol/ga4/validating-events)

## Terraform Infrastructure as Code

| Root | Scope |
| --- | --- |
| `infra/bootstrap` | Private state bucket, versioning, encryption and public-access block |
| `infra/azure` | Resource group, SWA, Entra applications, API scope and service principals |
| `infra/aws` | HTTP API and authorizer, Lambda/API roles, DynamoDB, private S3, event notification, log groups and analytics secret container |
| `infra/cicd` | GitHub AWS OIDC provider, separate Plan and Deploy IAM roles, Azure application, federation and scoped RBAC |

## Remote State Architecture

The four stack keys are `bootstrap/terraform.tfstate`, `azure/terraform.tfstate`, `aws/terraform.tfstate` and `cicd/terraform.tfstate`. S3 encryption, versioning, public-access block and Terraform `.tflock` files protect storage and coordinate Terraform runs. Azure state can contain the SWA deployment credential. Grant state access by key and keep plans and state out of public output.

## CI/CD Pipeline

```mermaid
flowchart LR
  PR["Pull request to main"] --> CI["Frontend and backend checks"]
  PR --> Validate["Terraform fmt and validate · four roots"]
  PR --> Review["Owner reviews exact PR head"]
  Review --> Comment["Owner requests a plan for that SHA"]
  Comment --> PlanOIDC["AWS OIDC · Plan role"]
  PlanOIDC --> PRPlan["Live AWS plan · summary counts"]
  CI --> Merge["Review and merge to main"]
  Validate --> Merge
  PRPlan --> Merge
  Merge --> Build["Build and test app and Lambda packages"]
  Build --> DeployOIDC["AWS OIDC · Deploy role"]
  DeployOIDC --> Apply["AWS plan, code-only gate and saved plan apply"]
  Apply --> AzureOIDC["Azure OIDC"]
  AzureOIDC --> SWA["Retrieve and mask SWA token · deploy SPA"]
  SWA --> Check["Verify SPA, protected API and CORS"]
  State[("Private versioned S3 state and locks")]
  PRPlan --> State
  Apply --> State
  Manual["Authorized operator · bootstrap, Azure, CI/CD and non-code AWS changes"] --> State
```

For pipeline evidence use the [reviewed AWS Plan run](https://github.com/altunberg/cloud-study-planner/actions/runs/49098869750), [OIDC verification](https://github.com/altunberg/cloud-study-planner/actions/runs/49098518626) and [final production deployment](https://github.com/altunberg/cloud-study-planner/actions/runs/49098518703). Azure, bootstrap and CI/CD provisioning remain operator-run. Azure PR coverage runs Terraform Validate.

## OIDC Authentication

AWS Plan and Deploy use separate role policies. The reviewed Plan checks the repository-owner comment against the open PR head SHA and runs using the default-branch workflow. The AWS trust migration scoped the Plan role to `main` and removed Azure state access from the Deploy role. The Deploy role updates code on two existing Lambda functions. Azure federates the `main` workflow to an Entra service principal, then retrieves and masks the SWA deployment credential. [Rollout and permission boundaries](docs/deployment.md#reviewed-pr-plan-and-production-deployment)

## Prerequisites

Node.js 24 with npm, Terraform 1.17.2, AWS CLI v2, Azure CLI, Git and optionally GitHub CLI. Use an authorized AWS account, an Azure subscription and Entra tenant, a GA4 property with a Web data stream and a GitHub repository with Actions. [Setup and access details](docs/deployment.md#prerequisites)

## Complete Deployment Instructions

[Deploy from a clean environment](docs/deployment.md) covers budgets, local bootstrap state, S3 migration, Azure and Entra, AWS output wiring, GA4 configuration, Secrets Manager, OIDC, first deployment, troubleshooting and rollback.

## Local Development Instructions

Build and test from the corresponding project directories. For local sign-in, copy `frontend/.env.example` to `frontend/.env.local` and set the authorized development tenant, SPA client, API scope and API URL. Leave browser analytics settings blank. Run `npm run dev` inside `frontend` and open `http://localhost:5173/`. This project uses a deployed API for integration. Use only an approved test endpoint and synthetic data.

## Testing and Verification

| Area | Command |
| --- | --- |
| Frontend, from `frontend` | `npm ci`, `npm run lint`, `npm test`, `npm run build` |
| Backend, from `backend` | `npm ci`, `npm run typecheck`, `npm test`, `npm run build` |
| Terraform, from the repo root | `terraform fmt -check -recursive infra`. For each root run `terraform init -backend=false -lockfile=readonly` and `terraform validate`. |
| Code-only Apply gate, from the repo root | `python -m unittest discover -s .github/scripts -p "test_*.py"` |
| Production | [Browser, API, processing and Realtime checks](docs/deployment.md#production-verification) |

## Estimated and Actual Cloud Costs

The modeled monthly cost is **USD 1.67 gross** or **about USD 0.41** if the stated AWS free allowances are available. See the [monthly estimate and regional rates](docs/costs.md#estimated-monthly-cost).

**December 1–13, 2026 · USD 0.00 combined net reported to date.** These account-level figures reflect the reports available on December 13. They may include unrelated activity and exclude delayed charges. The final invoice and project-only total remain open.

| Report | Result as of December 13, 2026 |
| --- | --- |
| [AWS Cost Explorer](docs/costs.md#aws-cost-explorer) | Displayed total -$0.00 across 10 services. Gross charges and credits cannot be separated from this figure. |
| [Azure Cost Analysis](docs/costs.md#azure-cost-analysis) | No cost reported during this period. |
| [Azure Billing Summary](docs/costs.md#azure-billing-summary) | $0.00 due, $200.00 in remaining credits and $0.00 in used credits. |

**Billing screenshots**

- [Azure Cost Analysis · December 1–13, 2026](docs/evidence/azure-cost-analysis.png) shows no reported cost for the period.
- [AWS Cost Explorer · December 1–13, 2026](docs/evidence/aws-cost-explorer.png) shows a rounded total of -$0.00 across 10 services. The owner checked the Azure Billing Summary separately.

## Budget Monitoring

The audit confirmed monthly USD 5 alerts in both providers. Set alerts before provisioning a new environment. Budget alerts are notifications. Track account eligibility and usage independently of the alert thresholds. The project's assignment limit is USD 30 across providers.

## Security Considerations

Keep write access limited to trusted maintainers. Use reviewed changes for workflows and Terraform. Where the existing plan supports branch protection, require relevant successful checks and reviews. Keep secret values, raw plan output, state, signed URLs and tokens out of repository history, logs and demo captures. The deployment plan rejects unapproved resource changes and the IAM role independently limits AWS write operations. [Deployment safeguards](docs/deployment.md#reviewed-pr-plan-and-production-deployment)

## Manual Configuration Exceptions

| Item | Reason and evidence |
| --- | --- |
| AWS and Azure budgets | The account owner configured these billing controls. AWS CloudTrail records the project budget before the state bucket was created. The Azure Activity Log records the budget write before the first project resource group write. |
| GA4 property, Web stream, Enhanced measurement and Measurement Protocol credential | Admin configuration in the existing reporting property. The stream must have Enhanced measurement off before browser rollout. |
| Secret value | Entered securely outside Terraform so its value stays out of declarative files and Terraform state. Terraform manages the container and IAM. |
| First state bootstrap and migration | An operator creates the S3 backend with Terraform using local state, then migrates it. Maintaining a private remote state store requires this initial handoff. |
| Entra consent and demo users | Existing organizational accounts, tenant policy and consent are administered by the tenant owner. Terraform manages the app registrations and API scope. |
| GitHub repository, permissions, variables, sharing and rules | Repository administration and approved account access are handled in GitHub. Branch protection was absent at the audit and is subject to plan availability and owner approval. |
| Initial frontend publication and infrastructure applies | An operator provisions the initial resources and can perform an authorized first publish. Historical initial publication predates the current automated pipeline. Azure infrastructure remains operator-run. |

## Known Limitations

- A valid presigned POST can be reused until it expires. Signature checks validate an ETag-consistent sample, while download still resolves the current object key. Binding downloads to an immutable verified version would require S3 versioning, version-aware processing and additional permission review.
- A failed or abandoned upload can leave a pending metadata record. Browser polling stops and users can request another check. Retention and reconciliation belong in later operational work.
- Analytics is best effort. Browser blockers can block optional reporting. Repeated create requests are separate task creations. Independent cloud deployments can leave different versions active after a partial failure.
- Before recording, rehearse the authenticated task and document flows and check that the Realtime report is visible without exposing personal data.

## Team Contributions

**Amed Altun** completed this project individually. His contributions covered the
application design and implementation, Azure and AWS infrastructure, CI/CD,
authentication, analytics, testing, and project documentation.

## Demo Video

[Watch the Cloud Study Planner demo on YouTube](https://youtu.be/iNJPyiQ9Jhg) (7 min 46 sec, unlisted, Turkish).

| Start | Topic |
| --- | --- |
| 00:00 | Project and multi-cloud architecture |
| 00:54 | Microsoft Entra ID sign-in |
| 01:33 | Tasks and DynamoDB persistence |
| 02:21 | Private S3 uploads, Lambda trigger and CloudWatch logs |
| 03:48 | GA4 Realtime and analytics consent |
| 04:26 | Terraform and remote state |
| 05:39 | Pull request checks, reviewed AWS plan, deployment and OIDC |
| 06:19 | Secrets Manager and API access control |
| 06:52 | Costs, budget alerts and cleanup plan |

## Resource Cleanup

After recording and preserving submission evidence, follow the [dependency-aware cleanup guide](docs/cleanup.md). The account holder approves destructive operations separately.

