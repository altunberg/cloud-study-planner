# Cloud Cost Estimate and Evidence

**Pricing verified:** December 6, 2026 · **Currency:** USD · **Regions:** AWS Europe (Stockholm), Azure East US 2.

## Estimated monthly cost

The model uses 730 hours, 2,000 HTTP API requests and corresponding Lambda calls at 350 ms, 100 processor calls at 500 ms, 128 MiB per function, and two DynamoDB Standard tables at 1 RCU and 1 WCU each. It assumes 100 uploads, 0.1 GB of stored documents, 0.1 GB total internet egress and 0.05 GB of log ingestion.

| Meter | Monthly usage and rate | Gross USD |
| --- | --- | ---: |
| API Gateway HTTP API | 2,000 × $1.06 per million | 0.00212 |
| Lambda x86 | 2,100 × $0.20 per million plus 93.75 GB-s × $0.0000166667 | 0.00198 |
| DynamoDB Standard | 730 h × (2 RCU × $0.000140 + 2 WCU × $0.000698) plus 0.01 GB-month × $0.269 | 1.22617 |
| Documents in S3 Standard | 0.1 GB-month × $0.023 plus 100 Tier 1 and 400 Tier 2 requests at $0.005 and $0.0004 per thousand | 0.00296 |
| S3 remote state | 0.02 GB-month incl. versions × $0.023 plus 100 Tier 1 and 300 Tier 2 requests incl. locks | 0.00108 |
| Internet egress | 0.1 GB × $0.09 | 0.00900 |
| Secrets Manager | One secret plus 200 calls at $0.05 per 10,000 | 0.40100 |
| CloudWatch Logs | 0.05 GB × $0.54 ingestion and 0.012 GB-month × $0.028 for seven-day retention | 0.02734 |
| Azure Static Web Apps Free | One app within the Free quotas | 0.00000 |
| Existing Entra tenant and standard GA4 | No incremental identity or Analytics upgrade in this scenario | 0.00000 |
| **Gross per month** | **Before allowances, credits and tax** | **1.67** |

The AWS published allowances for Lambda, DynamoDB Standard provisioned capacity and storage, CloudWatch Logs, and internet egress can cover approximately **USD 1.26** under this workload if the account is eligible and has unused allowances. DynamoDB's gross column uses the marginal paid rate before the free capacity tier. The **conditional payable estimate is about USD 0.41 per month**, before tax, with those allowances and no credits. The conservative gross estimate is **USD 1.67 per month**. Student credit balance, short-term offers and Secrets Manager trial eligibility are pending billing evidence. No credits or trial discounts have been subtracted.

Rates come from the [AWS Price List service](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/price-changes.html) and Stockholm offer files for [API Gateway](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonApiGateway/current/eu-north-1/index.json), [Lambda](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSLambda/current/eu-north-1/index.json), [DynamoDB](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonDynamoDB/current/eu-north-1/index.json), [S3](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonS3/current/eu-north-1/index.json), [transfer](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSDataTransfer/current/eu-north-1/index.json), [Secrets Manager](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSSecretsManager/current/eu-north-1/index.json) and [CloudWatch](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonCloudWatch/current/eu-north-1/index.json). Compare the official [CloudWatch price page](https://aws.amazon.com/cloudwatch/pricing/), [DynamoDB price page](https://aws.amazon.com/dynamodb/pricing/), and [Azure Static Web Apps Free price page](https://azure.microsoft.com/en-us/pricing/details/app-service/static/).

## Budget monitoring

Both providers had monthly USD 5 budget alerts. AWS had actual and forecast email thresholds. Azure subscription-level actual thresholds were 50%, 80% and 100%.

| Provider | Project budget evidence | Initial infrastructure evidence |
| --- | --- | --- |
| AWS | CloudTrail recorded `CreateBudget` on December 5, 2026 at 12:25:26 Turkey time. | S3 recorded state bucket creation at 12:44:43 the same day. |
| Azure | The Activity Log recorded a successful write to the current budget on December 4, 2026 at 16:36:05 Turkey time. | The first recorded project resource group write was December 5, 2026 at 19:25:31 Turkey time. |

The December 13 budget views showed **AWS USD 0.096** and **Azure USD 0.00** for the current budget period. Project-scoped billing evidence is still pending. The alerts notify the owner of threshold crossings.

## Actual project costs

| Evidence | Value |
| --- | --- |
| Project start date | [First project resource creation date pending evidence] |
| Cost reporting cutoff | [End date and time zone pending] |
| AWS project scope | [Dedicated account or attributable services, tags and resources] |
| Azure project scope | [Subscription and project resource group, plus any other attributable items] |
| AWS gross / verified credits / payable | [Pending Cost Explorer or Bills export] |
| Azure gross / verified credits / payable | [Pending Cost Analysis export and credit statement] |
| Combined actual cost in USD | [Pending reconciled total] |
| Actual AWS cost screenshot | [Add approved, redacted screenshot] |
| Actual Azure cost screenshot | [Add approved, redacted screenshot] |

1. In **AWS Billing and Cost Management → Cost Explorer**, set a custom range from first project provisioning through recording or cleanup. Group by **Service** and filter to project tags or the dedicated account. Reconcile untagged items using **Bills** and check **Credits** separately. Save the chart and keep a private CSV for reconciliation.
2. In **Azure Cost Management + Billing → Cost Management → Cost analysis**, select the correct subscription, use the same range and filter to `cloud-study-planner-rg`. Use the **Actual cost** metric and check any attributable costs outside that resource group. Capture the chart and use the billing account's credits view if supported.
3. Capture the date range, scope, currency and totals. In both providers capture the budget settings separately. Redact contacts and account identifiers. Add the real screenshots as relative links after review. Recheck delayed charges after cleanup. The USD 30 requirement remains pending until the full-period costs are reconciled.
