# Cloud Study Planner

[Watch the demo](https://youtu.be/iNJPyiQ9Jhg) · [Open the app](https://calm-cliff-042126f0f.3.azurestaticapps.net/) · [Deployment guide](docs/deployment.md)

I built Cloud Study Planner for my Cloud Computing course at Akdeniz University. I wanted one place to keep my course notes and see which assignments I still had to finish.

After signing in with Microsoft, you can add and edit tasks, filter them by completion and track your progress. You can also upload, download and delete study files. The app accepts PDF, PNG and JPEG files up to 5 MiB each.

The live app requires an account in the configured Microsoft Entra tenant. The video shows the full workflow and remains available after I take down the cloud resources.

## Architecture Diagram

```mermaid
flowchart TB
  subgraph Azure["Microsoft Azure"]
    Web["Static Web Apps · East US 2"]
    Identity["Microsoft Entra ID"]
  end
  Web -->|React app| Browser["Student's browser"]
  Browser <-->|MSAL sign-in| Identity
  Browser -->|Access token| Gateway
  Browser <-->|Signed upload and download| Files
  subgraph AWS["AWS · Stockholm"]
    Gateway["API Gateway · JWT authorizer"] --> API["API Lambda"]
    API --> Tasks[("DynamoDB · tasks")]
    API --> Documents[("DynamoDB · documents")]
    API -->|Delete file| Files[("Private S3 bucket")]
    Files -->|ObjectCreated| Worker["Document processor Lambda"]
    Worker -->|READY or FAILED| Documents
    API -->|Read GA4 credential| Secrets["Secrets Manager"]
    API --> Logs["CloudWatch Logs"]
    Worker --> Logs
  end
  Browser -->|Upload event with consent| GA["Google Analytics 4"]
  API -->|Task events| GA
```

### Why I split the app this way

I used **Azure Static Web Apps** because the React frontend builds to static files and the Free plan includes HTTPS. My subscription blocked new Static Web Apps in West Europe, so I deployed the site in East US 2. The resource group stayed in West Europe.

On **AWS**, API Gateway and Lambda handle requests without an always-running server. DynamoDB lets me query a student's tasks and documents by user ID. I used S3 for the files so the browser can upload them directly, and a separate Lambda can process each upload independently.

### What happens when I upload a file?

1. MSAL obtains an access token. API Gateway validates its issuer, audience, lifetime and `access_as_user` scope. The API uses the tenant and object IDs from the token to identify the owner.
2. The API creates a document record and returns a signed S3 form valid for five minutes. The form fixes the object key, file size and content type. The bucket blocks public access.
3. S3 sends an `ObjectCreated` event to the processor. It checks the metadata and file header, then updates the DynamoDB record. I use CloudWatch to check the result when a file stays pending.
4. The browser checks the status for up to two minutes. Once the file is `READY`, its owner can request a five-minute download link.

The header check cannot detect malware. A signed upload form can also be reused until it expires. If I extended the project, I would tie downloads to the exact S3 version that passed validation.

## Analytics

I track uploads separately from processing. With browser analytics enabled, the frontend sends `document_upload_completed` when S3 accepts the upload. The file may still be processing at that point. Users can change their choice in the footer.

The API reports `task_created` and `task_completed` independently through GA4 Measurement Protocol. It reads the credential from AWS Secrets Manager at runtime and caches it for five minutes. The backend uses synthetic client IDs, so I use these events to count actions rather than individual students.

### GA4 Realtime verification

On December 13, 2026, I uploaded a file on the deployed site and saw one `document_upload_completed` event in [GA4 Realtime](docs/evidence/ga4-realtime.png). The screenshot also shows both task events.

## Deployment

The [deployment guide](docs/deployment.md) covers prerequisites, account-specific settings, the first deployment and rollback. For a fresh environment, set up budget alerts first and replace the repository's account, tenant and resource identifiers with your own.

| Order | Terraform directory | What it creates |
| --- | --- | --- |
| 1 | [bootstrap](infra/bootstrap) | Private, encrypted and versioned S3 bucket for state |
| 2 | [azure](infra/azure) | Resource group, static site, Entra registrations, API scope and service principals |
| 3 | [aws](infra/aws) | API, Lambda functions, IAM roles, tables, document bucket, event notification, logs and secret container |
| 4 | [cicd](infra/cicd) | GitHub OIDC trust, AWS Plan and Deploy roles, Azure federation and resource group permissions |

Each directory has its own state key and lock file in S3. Azure state can contain the deployment credential, so the AWS plan and deployment jobs have no access to that state.

### Manual configuration exceptions

- I set up a USD 5 monthly alert on each provider through its billing console before provisioning the project.
- I started the bootstrap stack with local state, then migrated it to the S3 bucket it created.
- I configured the GA4 property and web stream, disabled Enhanced Measurement and entered the Measurement Protocol credential directly in Secrets Manager to keep its value out of Terraform state.
- Entra users and consent depend on the existing tenant. I managed repository access and Actions settings in GitHub.
- I ran the initial infrastructure deployments and first frontend publication manually. I still run Terraform separately for Azure infrastructure, bootstrap, CI/CD permissions and AWS infrastructure changes outside the release workflow.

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

Checks run automatically on pull requests. After reviewing the changes, I request the AWS plan with `/terraform-plan <commit SHA>`. The workflow runs from `main` and checks that the commit still matches the pull request. This keeps cloud access separate from automatic checks on contributor code.

On merge, the deployment workflow allows code updates to the two existing Lambda functions. It then signs in to Azure through OIDC, retrieves the deployment token and publishes the frontend. [Deployment safeguards](docs/deployment.md#reviewed-pr-plan-and-production-deployment)

The release in the video is [PR #5](https://github.com/altunberg/cloud-study-planner/pull/5). Its [AWS plan](https://github.com/altunberg/cloud-study-planner/actions/runs/49119084810), [OIDC check](https://github.com/altunberg/cloud-study-planner/actions/runs/49119201747) and [deployment](https://github.com/altunberg/cloud-study-planner/actions/runs/49119201736) are available in GitHub Actions.

## Local development

Use Node.js 24 and npm. Copy `frontend/.env.example` to `frontend/.env.local`, configure the Entra tenant, SPA client, API scope and deployed API URL, and leave the browser analytics settings empty. Register the local redirect URI and allow the development origin as described in the [setup guide](docs/deployment.md).

```sh
cd frontend
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173/). The local frontend calls the deployed API.

| Working directory | Checks |
| --- | --- |
| `frontend` | `npm ci && npm run lint && npm test && npm run build` |
| `backend` | `npm ci && npm run typecheck && npm test && npm run build` |
| Repository root | `terraform fmt -check -recursive infra` |
| Each Terraform directory in a fresh checkout | `terraform init -backend=false -lockfile=readonly && terraform validate` |
| Repository root | `python -m unittest discover -s .github/scripts -p "test_*.py"` |

## Estimated and Actual Cloud Costs

I estimated **USD 1.67 per month** before credits and free allowances, or **USD 0.41** with the free allowances described in [my cost breakdown](docs/costs.md). The assignment limit is USD 30 for the whole project.

| Account report, December 1–13, 2026 | What I saw |
| --- | --- |
| [AWS Cost Explorer screenshot](docs/evidence/aws-cost-explorer.png) | A rounded total of -$0.00 across 10 services. The view does not separate gross charges from credits. |
| [Azure Cost Analysis screenshot](docs/evidence/azure-cost-analysis.png) | No cost reported for the period. |
| [Azure billing summary](docs/costs.md#azure-billing-summary) | $0.00 due, $200.00 remaining credit and $0.00 used. |

The two accounts showed **USD 0.00 combined net cost** as of December 13. These figures cover the accounts as a whole and may change as charges arrive. The final project cost still needs a billing check after cleanup.

## Team Contributions

**Amed Altun** · I completed this project individually. I built the frontend and API, configured both cloud environments, wrote the Terraform and GitHub Actions workflows, tested the application and recorded the demo.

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

The [cleanup guide](docs/cleanup.md) covers the order for removing resources, preserving the state bucket until the last step and checking both accounts for delayed charges.
