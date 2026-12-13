# Resource Cleanup After the Demo

Use this guide after recording and confirming the instructor's submission and live access requirements. Every destructive action requires separate, explicit authorization from the account holder. These are operator instructions for the project's resources.

## Preserve evidence and freeze automation

1. Back up the video and verify the instructor can play it. Preserve the repository, final commit, PR checks, Plan and Deploy summaries, architecture, budget and bill screenshots, GA4 Realtime evidence and sanitized processor evidence.
2. Decide which private documents and records must be retained. Export only authorized files or data to approved storage, verify integrity, and keep state, secrets and signed links out of submissions and recordings.
3. After repository-owner approval, disable **Production Deployment**, **Reviewed AWS Terraform Plan** and **Multi-Cloud OIDC Verification** in GitHub Actions. Wait for active deploys to finish or have the owner cancel them. Stop concurrent operator runs. Leave historical workflow runs and the private repository accessible.
4. Verify AWS account, profile and Stockholm region, and Azure subscription and tenant. Compare the four Terraform roots' private `terraform state list` outputs to AWS service inventory and Azure resource group contents, app registrations and enterprise applications. Tags alone may omit resources. Identify any shared OIDC provider, state bucket or unrelated Azure resources. Resolve shared ownership before preparing a destruction plan.

## Review and apply in dependency order

1. **CI/CD first.** Its Azure RBAC assignment depends on the resource group still being present. Review removal of only the project's AWS roles, Azure federated credential, role assignment and project service principal. If AWS's GitHub OIDC provider is shared, transfer or preserve it under its owner's approved management scope and confirm it is outside the destroy plan.
2. **AWS application.** Review retention requirements and empty only this project's documents bucket after data removal is separately authorized. The bucket uses `force_destroy = false`. Check object versions, delete markers and incomplete uploads if relevant. Build Lambda artifacts if Terraform needs archive inputs. Review the API, both Lambdas, event connection, DynamoDB tables, CloudWatch groups, application IAM and secret container in the plan. The secret uses a seven-day recovery window. Verify deletion scheduling and later removal. Revoke only this project's GA4 credential in the Web stream if approved and no environment uses it.
3. **Azure application.** Inventory the complete resource group because deleting it can remove resources absent from state. Confirm project SWA and Entra API/SPA app registrations and service principals. Preserve existing tenant accounts, shared apps and unrelated resources.

For each root, the authorized operator uses the existing backend and inputs to create and privately inspect a destroy plan. For example, from the repository root:

```bash
terraform -chdir=infra/cicd plan -destroy -out=cleanup-cicd.tfplan
```

Apply a saved destroy plan only with approval for its exact actions and target. The corresponding operator command is `terraform -chdir=infra/cicd apply cleanup-cicd.tfplan`. Repeat review for each root and dispose of saved plans securely. Recreate the plan if state or configuration changes.

## Migrate remote state and remove the backend last

1. Confirm all application and CI/CD cleanup is finished and that the bucket is dedicated to this project. Preserve the needed state backups in protected storage. The bootstrap root stores its own state in the bucket. Move it to an approved surviving backend, or use protected local state in a private workspace. Configure the destination and run `terraform -chdir=infra/bootstrap init -migrate-state` while the original bucket is still accessible. Read the migration prompts and verify the new `terraform state list`.
2. Verify that all required state is recoverable from the surviving location. After separate approval, remove all versions and delete markers from the project state bucket. Leave active locks and shared keys alone. Use the migrated bootstrap state to review the last destroy plan. Apply only after separate approval.
3. Verify AWS API Gateway, Lambda, S3, DynamoDB, CloudWatch, IAM and scheduled secret deletion. Recheck the Azure subscription and Entra objects for project resources and note approved exclusions. Keep an inventory and deletion timestamp for the evidence package.
4. Track delayed billing in **AWS Bills / Cost Explorer** and **Azure Cost Analysis**, then update [the actual cost record](costs.md). Keep alerting until the bill is reconciled. With account-holder approval, remove only dedicated project budgets. Leave shared billing alerts and post-teardown deployment safeguards in place.
