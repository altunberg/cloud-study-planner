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

The AWS published allowances for Lambda, DynamoDB Standard provisioned capacity and storage, CloudWatch Logs, and internet egress can cover approximately **USD 1.26** under this workload if the account is eligible and has unused allowances. DynamoDB's gross column uses the marginal paid rate before the free capacity tier. The **conditional payable estimate is about USD 0.41 per month**, before tax, with those allowances and no credits. The conservative gross estimate is **USD 1.67 per month**. The estimate excludes credits and trial discounts. AWS trial eligibility and actual credit usage remain unverified.

Rates come from the [AWS Price List service](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/price-changes.html) and Stockholm offer files for [API Gateway](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonApiGateway/current/eu-north-1/index.json), [Lambda](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSLambda/current/eu-north-1/index.json), [DynamoDB](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonDynamoDB/current/eu-north-1/index.json), [S3](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonS3/current/eu-north-1/index.json), [transfer](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSDataTransfer/current/eu-north-1/index.json), [Secrets Manager](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSSecretsManager/current/eu-north-1/index.json) and [CloudWatch](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonCloudWatch/current/eu-north-1/index.json). Compare the official [CloudWatch price page](https://aws.amazon.com/cloudwatch/pricing/), [DynamoDB price page](https://aws.amazon.com/dynamodb/pricing/), and [Azure Static Web Apps Free price page](https://azure.microsoft.com/en-us/pricing/details/app-service/static/).

## Budget monitoring

Both providers had monthly USD 5 budget alerts. AWS had actual and forecast email thresholds. Azure subscription-level actual thresholds were 50%, 80% and 100%.

| Provider | Project budget evidence | Initial infrastructure evidence |
| --- | --- | --- |
| AWS | CloudTrail recorded `CreateBudget` on December 5, 2026 at 12:25:26 Turkey time. | S3 recorded state bucket creation at 12:44:43 the same day. |
| Azure | The Activity Log recorded a successful write to the current budget on December 4, 2026 at 16:36:05 Turkey time. | The first recorded project resource group write was December 5, 2026 at 19:25:31 Turkey time. |

The December 13 budget dashboards showed USD 0.096 for AWS and USD 0.00 for Azure. These indicators track alert thresholds. The available reports do not explain the difference between the AWS budget indicator and the rounded Cost Explorer net figure. The combined net figure therefore excludes the separate budget indicator.

## Reported costs through December 13, 2026

The project owner checked the account-level reports on December 13, 2026. For December 1–13, the **combined reported net amount was USD 0.00** at displayed precision. This interim figure is below the USD 30 assignment limit. Account scope can include other workloads, and late charges can change the total. A final project-only amount requires reconciliation after cleanup.

### AWS Cost Explorer

The [AWS Cost Explorer screenshot](evidence/aws-cost-explorer.png) shows a rounded total of **-$0.00** across **10 services** for December 1–13, 2026, with no filters applied. The displayed amount cannot establish an exact zero balance, the gross cost of usage, the value of credits applied or which services belonged to the project. The monthly estimate above cannot supply those missing amounts.

### Azure Cost Analysis

The [billing account view for December 1–13](evidence/azure-cost-analysis.png) displayed “No cost reported during this period.” This records what the dashboard showed at the cutoff. Costs may appear later.

### Azure Billing Summary

On December 13 the owner reported **$0.00 due**, **$200.00 remaining credits** and **$0.00 used credits**. These are account balances. The remaining credit balance does not reduce the reported AWS amount.

## Evidence and final reconciliation

The two billing screenshots are cropped to omit account navigation and contact details. The Azure Billing Summary balances are owner-reported. The Azure screenshot shows the billing account scope. The budget alert applies at subscription scope.

After recording and cleanup, check for delayed charges through the last day of usage. Compare AWS Bills and Credits with Cost Explorer by service and project tags. Check Azure Cost Analysis for `cloud-study-planner-rg` and any project charges outside the group. Record attributable gross usage, verified credits and the combined payable amount against the USD 30 limit. Keep the dated snapshot above for comparison.
