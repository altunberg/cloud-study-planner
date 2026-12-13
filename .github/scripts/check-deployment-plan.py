import json
import sys
from hashlib import sha256


LAMBDA_ADDRESSES = {"aws_lambda_function.backend", "aws_lambda_function.processor"}
ARCHIVE_ADDRESSES = {"data.archive_file.backend", "data.archive_file.processor"}
DYNAMODB_ADDRESSES = {"aws_dynamodb_table.tasks", "aws_dynamodb_table.documents"}
# SHA-256 of the current AWS-managed alias/aws/dynamodb key ARN in this deployment.
DYNAMODB_MANAGED_KEY_SHA256 = "a4a190addddcbd99e28dbe6bf65271ff8cac5a726a33d5bd5c221ac277a33a2c"
CODE_FIELDS = {"source_code_hash", "filename"}
COMPUTED_CODE_FIELDS = {
    "code_sha256",
    "last_modified",
    "qualified_arn",
    "qualified_invoke_arn",
    "signing_job_arn",
    "signing_profile_version_arn",
    "source_code_size",
    "version",
}


def unknown_paths(value):
    if isinstance(value, dict):
        return any(unknown_paths(item) for item in value.values())
    if isinstance(value, list):
        return any(unknown_paths(item) for item in value)
    return value is True


def allowed_update(change):
    before = change.get("before")
    after = change.get("after")
    unknown = change.get("after_unknown")
    if not all(isinstance(value, dict) for value in (before, after, unknown)):
        return False

    changed = {key for key in before.keys() | after.keys() if before.get(key) != after.get(key)}
    # Provider-owned outputs can become unknown as a Lambda code bundle changes.
    computed = {key for key in COMPUTED_CODE_FIELDS if unknown_paths(unknown.get(key))}
    return (
        bool((changed | unknown.keys()) & CODE_FIELDS)
        and changed <= CODE_FIELDS | computed
        and all(key in CODE_FIELDS | computed or not unknown_paths(value)
                for key, value in unknown.items())
        and not change.get("replace_paths")
    )


def allowed_resource(resource):
    change = resource["change"]
    actions = change["actions"]
    address = resource["address"]
    mode = resource["mode"]
    if resource.get("previous_address") or resource.get("deposed") or change.get("importing"):
        return False
    if actions == ["no-op"]:
        return mode in {"managed", "data"}
    if mode == "data":
        return address in ARCHIVE_ADDRESSES and actions == ["read"]
    return (
        mode == "managed"
        and address in LAMBDA_ADDRESSES
        and resource.get("type") == "aws_lambda_function"
        and actions == ["update"]
        and allowed_update(change)
    )


def allowed_drift(resource):
    change = resource["change"]
    if (
        resource.get("address") not in DYNAMODB_ADDRESSES
        or resource.get("mode") != "managed"
        or resource.get("type") != "aws_dynamodb_table"
        or resource.get("provider_name") != "registry.terraform.io/hashicorp/aws"
        or resource.get("previous_address")
        or resource.get("deposed")
        or change.get("importing")
        or change.get("replace_paths")
        or change["actions"] != ["update"]
        or unknown_paths(change.get("after_unknown"))
    ):
        return False

    before = change["before"]
    after = change["after"]
    if not isinstance(before, dict) or not isinstance(after, dict):
        return False
    before_blocks = before.get("server_side_encryption")
    after_blocks = after.get("server_side_encryption")
    if not all(
        isinstance(blocks, list) and len(blocks) == 1 and isinstance(blocks[0], dict)
        for blocks in (before_blocks, after_blocks)
    ):
        return False

    old_sse, new_sse = before_blocks[0], after_blocks[0]
    old_key, new_key = old_sse.get("kms_key_arn"), new_sse.get("kms_key_arn")
    if old_sse.get("enabled") is not True or new_sse.get("enabled") is not True:
        return False
    if not isinstance(old_key, str) or not isinstance(new_key, str):
        return False
    if bool(old_key) == bool(new_key):
        return False
    # The provider represents the DynamoDB default KMS key as an empty string.
    if sha256((old_key or new_key).encode("utf-8")).hexdigest() != DYNAMODB_MANAGED_KEY_SHA256:
        return False
    return {**before, "server_side_encryption": [{**old_sse, "kms_key_arn": new_key}]} == after


def deployment_allowed(plan):
    if (
        not plan["format_version"].startswith("1.")
        or plan.get("complete") is not True
        or plan.get("errored") is not False
        or plan.get("deferred_changes")
        or plan.get("action_invocations")
        or not isinstance(plan["planned_values"]["root_module"], dict)
    ):
        return False
    resources = plan.get("resource_changes", [])
    outputs = plan.get("output_changes", {})
    drift = plan.get("resource_drift", [])
    return (
        isinstance(resources, list)
        and isinstance(outputs, dict)
        and isinstance(drift, list)
        and all(allowed_resource(resource) for resource in resources)
        and all(allowed_drift(resource) for resource in drift)
        and all(change["actions"] == ["no-op"] for change in outputs.values())
    )


if __name__ == "__main__":
    try:
        accepted = deployment_allowed(json.load(sys.stdin))
    except (AttributeError, KeyError, TypeError, ValueError):
        accepted = False

    if not accepted:
        sys.exit("Deployment plan rejected. Review it from an authorized terminal.")
    print("Deployment plan accepted: no infrastructure changes outside Lambda code.")
