# Deployment and Verification

Use the existing production environment for rehearsals once authorized. Reproducing it in another account requires that account's owner to approve the provisioning, cost and identity changes. Run the shell examples from the repository root using Bash unless a command specifies otherwise.

## Prerequisites

- Git, Node.js 24 with npm, AWS CLI v2, Azure CLI, Terraform 1.17.2, and Bash. GitHub CLI is useful for verifying repository checks. Terraform resolves providers from the committed lockfiles.
- An authorized AWS profile, an Azure subscription and Entra tenant with permission to manage their project resources, a GitHub repository with Actions, and access to the project's standard GA4 property and Web stream.
- Set a monthly USD 5 cost budget with email alerts in **AWS Billing and Cost Management → Budgets** and **Azure Cost Management → Budgets** before provisioning. Choose the proper billing scope. Save dated configuration evidence and check free or student-credit eligibility with the account owner. See [costs](costs.md).
- Identify the account and subscription before planning. The following commands display identifiers. Keep that output off recordings and shared logs.

```bash
aws sso login --profile <authorized-profile>
export AWS_PROFILE=<authorized-profile>
export AWS_REGION=eu-north-1
aws sts get-caller-identity
az login --tenant <authorized-tenant-id>
az account set --subscription <authorized-subscription-id>
az account show --query '{tenant:tenantId,subscription:id}'
```

Use your institution's authorized AWS sign-in method if it does not use IAM Identity Center.

## Reproduction values

| Value | Where to update for another environment |
| --- | --- |
| Project name, AWS account, region and state bucket | `infra/bootstrap` variables, all four `backend.tf` files, relevant AWS IAM ARNs and region in `infra/cicd` and workflows |
| Azure subscription, resource group, app name and regions | `infra/azure/versions.tf`, `infra/azure/hosting.tf`, `infra/cicd/versions.tf`, `infra/cicd/azure-permissions.tf` and workflow SWA commands |
| Tenant, Entra app owner and API binding | `infra/azure/auth.tf` SPA owner, `infra/aws/variables.tf` or ignored AWS `.tfvars`, and frontend build variables |
| API Gateway ID and URL | The refresh policy API ARN in `infra/cicd/aws-permissions.tf` and `VITE_API_URL` in both workflow build environments |
| GitHub OIDC identity | AWS and Azure trust definitions in `infra/cicd` and the Plan/Deploy AWS role ARNs plus Azure CI/CD app, tenant and subscription IDs in workflows. Match the repo's configured subject format. |
| Public analytics configuration | GitHub **Settings → Secrets and variables → Actions → Variables**. Set `GA4_MEASUREMENT_ID` and `GA4_ALLOWED_ORIGIN` for a reproduction. The primary deployment has versioned defaults. |

Frontend public environment variables are documented in `frontend/.env.example`. Origin strings have no trailing slash. Use the exact authorization URLs returned by Terraform. Keep per-account secret values out of `VITE_*` settings and all Terraform files.

## Bootstrap and migrate state

1. For a **new** deployment, use a clean checkout in a private directory. Update the destination bucket name and region in all root backend blocks. Confirm that the named bucket will belong to the selected account.
2. Temporarily rename `infra/bootstrap/backend.tf` to `backend.tf.disabled` in that setup workspace to initialize against local state. Run the following commands. Keep the saved plan and local state private.

   ```bash
   terraform -chdir=infra/bootstrap init -input=false
   terraform -chdir=infra/bootstrap plan -out=bootstrap.tfplan
   ```

3. Review the plan interactively. With account-owner approval, run `terraform -chdir=infra/bootstrap apply bootstrap.tfplan`. Confirm the S3 bucket exists with versioning, encryption and public-access block. Restore `backend.tf`, keeping the approved destination bucket and the bootstrap state key.
4. Run `terraform -chdir=infra/bootstrap init -migrate-state`. Read the source and destination prompts and approve the copy only for the project. Verify resource addresses with `terraform -chdir=infra/bootstrap state list`. Store or dispose of local backups under the account owner's data policy. For an already initialized deployment, confirm account and backend settings and use normal `init` against its existing state.
5. Use distinct root keys. Keep `use_lockfile = true` and serialize writes with the same backend lock. Keep saved plans and state out of attachments, Git, pipeline artifacts and screen recordings.

## Deploy Azure and configure Entra

1. Verify access to the target subscription, ability to register Entra applications, a valid app owner and the allowed SWA region. The primary resource group uses West Europe and the SWA uses East US 2 with the Free SKU. Match the existing values for maintenance.
2. Run `terraform -chdir=infra/azure init -input=false` and `terraform -chdir=infra/azure plan -out=azure.tfplan`. Review creation or update actions in the private terminal. With explicit approval, run `terraform -chdir=infra/azure apply azure.tfplan`.
3. Use named outputs `tenant_id`, `api_client_id`, `frontend_client_id`, `api_scope` and `frontend_url` with `terraform -chdir=infra/azure output -raw <name>`. Confirm the SPA app's **Authentication** redirects include the actual SWA URL and authorized local development URL. Confirm the API app's **Expose an API** URI and `access_as_user` scope. Complete tenant-managed consent if required. Use existing authorized test accounts.

## Deploy AWS

1. Wire the Azure tenant, API client ID (API audience) and SPA origin to `infra/aws`. For another account add an ignored `infra/aws/env.tfvars` for `entra_tenant_id`, `entra_api_client_id` and `allowed_origins`. The primary origin and `http://localhost:5173` are the current defaults. Build the Lambda artifacts.

   ```bash
   npm --prefix backend ci
   npm --prefix backend run build
   terraform -chdir=infra/aws init -input=false
   terraform -chdir=infra/aws plan -var-file=env.tfvars -out=aws.tfplan
   ```

   Omit `-var-file=env.tfvars` when using the primary environment's checked-in defaults. The AWS archive provider packages `backend/dist` and `backend/dist-processor` during the plan.

2. Review the plan. With explicit authorization run `terraform -chdir=infra/aws apply aws.tfplan`. Read named outputs `api_url`, `documents_bucket_name`, `analytics_secret_name` and the table/function outputs. Use `api_url` for frontend and post-deployment checks. Set the exact API ID in the AWS CI refresh policy if reproducing the stack.
3. Check API Gateway routes and JWT authorizer, DynamoDB tables, the private bucket and its Lambda notification. Read CloudWatch log group inventory from the expected AWS region.

## GA4 and Secrets Manager

1. In Google Analytics choose **Admin → Data collection and modification → Data streams → the project Web stream**. Confirm the stream URL and Measurement ID. The current ID is `G-YXL81N5NFT`. Turn **Enhanced measurement** off before enabling the browser integration, so automatic link, form and page events are outside the demo. Check the stream has no separate tags configured to collect those events.
2. Add the public `GA4_MEASUREMENT_ID` and `GA4_ALLOWED_ORIGIN` repository variables if reproducing the environment. The Vite build reads them as `VITE_GA4_MEASUREMENT_ID` and `VITE_GA4_ALLOWED_ORIGIN`. A local dev server, default test runner or other origin will not send this event.
3. In the same GA4 Web stream create or confirm the existing **Measurement Protocol API secret**. Open AWS **Secrets Manager → Secrets → the project's analytics secret → Retrieve secret value → Edit** in a private session and enter the `measurementId` and `apiSecret` key/value pairs. Avoid displaying this screen during the demo. Use the Terraform-managed secret container.
4. After rollout, sign in with an approved demo account, choose **Allow browser analytics** in the production footer, upload a harmless sample PDF, PNG or JPEG and wait for the successful upload response. In another tab open **GA4 → Reports → Realtime → Event count by Event name** and look for `document_upload_completed`. The browser event reflects S3 accepting the upload. Processor readiness is independently shown as `READY`.
5. For troubleshooting, allow a short reporting delay, confirm the property, check the footer opt-in, stream settings and browser blockers, then use Google Tag Assistant or inspect only the GA request's event name in a private session. Keep presigned requests, authentication traffic and HAR files out of evidence. Capture Realtime evidence only after the event appears. Use standard event counts for backend events. The Measurement Protocol validation endpoint checks payloads and writes no Realtime events. [GA4 Realtime](https://support.google.com/analytics/answer/9271392) · [Enhanced measurement controls](https://support.google.com/analytics/answer/9216061)

## Reviewed PR Plan and production deployment

1. In `infra/cicd` confirm the GitHub repository and immutable OIDC subject values, exact AWS account and resource ARNs, a valid Azure subscription and the target resource group. Use `terraform -chdir=infra/cicd init -input=false` and `terraform -chdir=infra/cicd plan -out=cicd.tfplan`. Review and apply the saved plan only after separate authorization for AWS IAM, Azure RBAC and Entra federation. The project may need to import an existing account-level GitHub OIDC provider if shared. Keep shared infrastructure outside the project's destroy scope.
2. Migrate the existing Plan role off the legacy `pull_request` subject before granting any new contributor write access. The scoped Plan role in this branch uses the default-branch OIDC context for an `issue_comment` workflow. The existing AWS Deploy and Azure subjects remain aligned with the production branch. Both AWS roles are trusted from `main`, so only trusted maintainers should have write access to it. AWS Plan retains read access to AWS state and mutation access only to its lock object. Deploy no longer accesses Azure state after the IAM change is applied. Neither role in this repository grants identity-federation mutation actions.
3. Automatic PR CI and Terraform Validate use no cloud credentials. For the real AWS Plan, inspect **Files changed**, including build scripts, dependency lockfiles, Terraform and providers. The personal repository owner posts `/terraform-plan <full-40-character-reviewed-head-sha>` as a PR conversation comment. The trusted workflow starts from the default branch, checks the commenter and exact current open PR head, then checks out that SHA. The run summary identifies the PR and SHA and lists create, update and delete counts. Ask for a new plan after new commits. Keep the link in the PR review. A dry run of the shell code or a YAML check is not production workflow evidence.
4. In **GitHub → Settings → Branches** or **Rules → Rulesets**, check plan support for private-repository protection. Where supported, protect `main`, require an approval when an independent reviewer is available, dismiss stale approvals, block direct force pushes and deletion, and require **Frontend Checks**, **Backend Checks**, and **Terraform Validate** after those checks have run. The comment-triggered reviewed Plan is linked to the reviewed PR SHA through its run summary. Review that run before merge. If plan support is unavailable, limit production repository write access to the owner and trusted maintainers. Check the [GitHub protection availability](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) for the current plan.
5. After approved merge, GitHub Actions tests and builds both applications, authenticates through AWS OIDC, saves a Terraform plan, applies after a code-only gate, authenticates with Azure OIDC, retrieves the SWA deployment token into a masked runner variable and publishes the built frontend. The concurrency group serializes production deployments. Protected smoke tests check frontend HTML availability, unauthenticated API responses and allowed CORS.
6. The **first** deployment in a new environment follows approved bootstrap and provisioning. Configure GitHub Actions with public Azure and AWS IDs, the discovered API endpoint, and the correct SWA name and origin. Review the final branch changes and merge through a PR. The checked-in workflows target the primary environment until you update these values.

For the security rollout to the existing deployment, review the exact transition PR before changing IAM. Arrange a one-time AWS plan from an authorized terminal for that PR because the new comment workflow is loaded from the default branch only after merge. Apply the scoped IAM trust migration with separate approval, merge with production approval, then exercise the new Plan workflow on a subsequent reviewed PR. Verify that the GitHub audit trail links its Plan to the reviewed SHA and that the old PR subject is gone.

### Azure plan and permission design

Run Azure infrastructure plans from an authorized operator terminal. A live Azure PR Plan would require access to the Azure remote state and appropriate Microsoft Graph and Azure management reads for refresh. PR validation works without these permissions. If the instructor requires Azure PR plan evidence, generate a reviewed, authorized operator plan and provide redacted summary counts. A future cloud workflow would require a separate Azure plan principal, reviewed default-branch trigger, restricted state-key access and narrowly scoped directory reads. No broad Graph permission is needed for the existing Azure SWA publication.

The current Azure deploy identity has resource-group Contributor. A narrower role can be evaluated with `Microsoft.Web/staticSites/read` and `Microsoft.Web/staticSites/listSecrets/action` on the SWA resource, plus any minimal read access verified for Azure CLI discovery and the OIDC smoke test. Test a replacement identity in an approved process before removing Contributor. This remains a design. It requires role-definition and role-assignment approval.

## Instructor access

Personal private repositories grant collaborators write access. If the instructor needs read-only access, confirm that the instructor accepts an approved private course-organization repository as the submission copy. Use that organization's **Read** role and keep live OIDC credentials and bindings with the original deployment repository. Preserve the final reviewed commit and agree how to share evidence from private Actions runs. Obtain approval for copying or granting access. The original repository's visibility and ownership can stay unchanged. [Personal repository permission levels](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/permission-levels-for-a-personal-account-repository) · [Organization repository roles](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization)

## Document deletion rollout

Before merging the deletion feature into an existing deployment, review a separate operator plan for the JWT-protected `DELETE /documents/{id}` route and the backend role's `s3:DeleteObject` and `dynamodb:DeleteItem` permissions. Limit them to the documents prefix and documents table. Obtain approval for the infrastructure changes first. The normal deployment gate will reject them. Keep the gate enabled and confirm the remaining deployment plan contains only allowed code updates.

After deployment use a disposable test file. Verify that cancellation keeps it, another account cannot delete it, and confirmed deletion removes both the object and row. Refresh to verify the result. If S3 succeeds but the database operation fails, retry deletion. An in-flight upload or a reused signed form can leave an orphan object until reconciled. Avoid deleting while an upload is in flight.

## Production verification

1. Open the production site and verify the SPA loads. From a terminal, request `/tasks` and `/documents` without a token. Expect HTTP 401. Use the deployed API URL already in project configuration.

   ```bash
   curl -sS -o /dev/null -w '%{http_code}\n' '<api-url>/tasks'
   curl -sS -o /dev/null -w '%{http_code}\n' '<api-url>/documents'
   ```

2. Sign in with an authorized demo user A. Create, refresh, edit, complete and delete a synthetic task. Reload after creation to show persistence. Verify two identical completion updates produce at most one backend completion event for an initially incomplete task.
3. Upload a small synthetic file, watch it become `READY`, confirm a processor log entry and download it. Compare its file hash privately if needed. Verify the documents bucket's public access block and ObjectCreated notification without displaying private object paths.
4. Sign out, use authorized demo user B and confirm user A's synthetic task and document are absent. In a private authorized API test use B's access to attempt a read/download or modification of a known synthetic test ID belonging to A. Expect an inaccessible record. Keep real tokens, URLs and user identifiers outside captures.
5. Verify browser Realtime as described above, then test with browser analytics declined to confirm the app still works. Verify production workflow results separately from local tests.

## Troubleshooting and rollback

- The deploy gate recognizes one DynamoDB state representation difference. AWS provider 6.75.0 can normalize the verified AWS-managed `alias/aws/dynamodb` key ARN to an empty string for the tasks and documents tables. The gate pins that ARN's SHA-256 digest, requires encryption to remain enabled and checks that every other attribute is identical. A deployment in another AWS account or region needs its own independently verified digest if the provider reports the same normalization. Table updates and other drift still require an operator review.

- For Entra errors, check the actual redirect URL, tenant and delegated consent. For API HTTP 401, check issuer, audience and `access_as_user`. For CORS, compare the exact origin with the Terraform allow list.
- For upload errors, use an in-range file with a genuine PDF/PNG/JPEG header. Expired authorizations require a new upload. Check sanitized API and processor CloudWatch logs and S3 event configuration. A slow processor may exceed the UI watch window. Use **Check document status** after it stops.
- If AWS succeeds but SWA publication fails, the previous frontend can still be served while the backend is new. Inspect the failed step and version compatibility. Retry the corrected deployment with approval if versions are compatible. Otherwise prepare a reviewed revert of the app source to the last good commit, build both Lambdas and the frontend, and merge it through the normal pipeline with approval. Inspect the saved-plan gate result. For infrastructure drift, use an authorized manual plan. Preserve state locking and version history. Never reuse an old saved plan after state changes.
