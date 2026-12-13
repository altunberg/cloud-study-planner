import runpy
import unittest
from hashlib import sha256
from pathlib import Path
from unittest.mock import patch


deployment_allowed = runpy.run_path(
    str(Path(__file__).with_name("check-deployment-plan.py"))
)["deployment_allowed"]


class DeploymentPlanTests(unittest.TestCase):
    def setUp(self):
        self.change = {
            "actions": ["update"],
            "before": {"source_code_hash": "old", "last_modified": "before", "timeout": 10},
            "after": {"source_code_hash": "new", "timeout": 10},
            "after_unknown": {"last_modified": True, "environment": [{}]},
        }
        self.resource = {
            "address": "aws_lambda_function.backend",
            "mode": "managed",
            "type": "aws_lambda_function",
            "change": self.change,
        }
        self.plan = {
            "format_version": "1.2",
            "complete": True,
            "errored": False,
            "planned_values": {"root_module": {}},
            "resource_changes": [self.resource],
        }

    def test_allows_code_update_or_no_changes(self):
        self.assertTrue(deployment_allowed(self.plan))
        self.plan["resource_changes"] = []
        self.assertTrue(deployment_allowed(self.plan))

    def test_rejects_unexpected_address(self):
        self.resource["address"] = "module.other.aws_lambda_function.backend"
        self.assertFalse(deployment_allowed(self.plan))

    def test_rejects_configuration_change_or_unknown(self):
        self.change["after"]["timeout"] = 30
        self.assertFalse(deployment_allowed(self.plan))
        self.change["after"]["timeout"] = 10
        self.change["after_unknown"]["environment"] = [{"variables": True}]
        self.assertFalse(deployment_allowed(self.plan))

    def test_rejects_create_delete_or_replacement(self):
        for actions in (["create"], ["delete"], ["delete", "create"]):
            with self.subTest(actions=actions):
                self.change["actions"] = actions
                self.assertFalse(deployment_allowed(self.plan))

    def test_rejects_drift_incomplete_and_unexpected_outputs(self):
        for key, value in (
            ("resource_drift", [self.resource]),
            ("complete", False),
            ("output_changes", {"api_url": {"actions": ["update"]}}),
        ):
            with self.subTest(key=key):
                self.assertFalse(deployment_allowed({**self.plan, key: value}))

    def test_rejects_moves_and_unexpected_data_reads(self):
        self.resource["previous_address"] = "aws_lambda_function.legacy"
        self.assertFalse(deployment_allowed(self.plan))
        del self.resource["previous_address"]
        self.resource.update(mode="data", address="data.archive_file.other")
        self.change["actions"] = ["read"]
        self.assertFalse(deployment_allowed(self.plan))
        self.resource["address"] = "data.archive_file.backend"
        self.assertTrue(deployment_allowed(self.plan))


class DynamoDBDriftTests(unittest.TestCase):
    def setUp(self):
        self.key_arn = "arn:aws:kms:eu-north-1:000000000000:key/example"
        digest = sha256(self.key_arn.encode("utf-8")).hexdigest()
        fixture_key = patch.dict(
            deployment_allowed.__globals__, {"DYNAMODB_MANAGED_KEY_SHA256": digest}
        )
        fixture_key.start()
        self.addCleanup(fixture_key.stop)
        self.before = {
            "read_capacity": 1,
            "write_capacity": 1,
            "server_side_encryption": [{"enabled": True, "kms_key_arn": self.key_arn}],
        }
        self.after = {
            **self.before,
            "server_side_encryption": [{"enabled": True, "kms_key_arn": ""}],
        }
        self.change = {"actions": ["update"], "before": self.before, "after": self.after}
        self.drift = {
            "address": "aws_dynamodb_table.documents",
            "mode": "managed",
            "type": "aws_dynamodb_table",
            "provider_name": "registry.terraform.io/hashicorp/aws",
            "change": self.change,
        }
        self.plan = {
            "format_version": "1.2",
            "complete": True,
            "errored": False,
            "planned_values": {"root_module": {}},
            "resource_drift": [self.drift],
        }

    def test_accepts_only_equivalent_key_representations_for_both_tables(self):
        self.assertTrue(deployment_allowed(self.plan))
        self.drift["address"] = "aws_dynamodb_table.tasks"
        self.change.update(before=self.after, after=self.before)
        self.assertTrue(deployment_allowed(self.plan))

    def test_rejects_another_key_or_indeterminate_key(self):
        for key in ("different-key", None):
            with self.subTest(key=key):
                self.before["server_side_encryption"][0]["kms_key_arn"] = key
                self.assertFalse(deployment_allowed(self.plan))

    def test_rejects_capacity_or_encryption_changes(self):
        self.after["read_capacity"] = 2
        self.assertFalse(deployment_allowed(self.plan))
        self.after["read_capacity"] = 1
        self.after["server_side_encryption"][0]["enabled"] = False
        self.assertFalse(deployment_allowed(self.plan))

    def test_rejects_other_tables_and_unknown_values(self):
        self.drift["address"] = "aws_dynamodb_table.other"
        self.assertFalse(deployment_allowed(self.plan))
        self.drift["address"] = "aws_dynamodb_table.tasks"
        self.change["after_unknown"] = {"server_side_encryption": [{"kms_key_arn": True}]}
        self.assertFalse(deployment_allowed(self.plan))

    def test_rejects_planned_table_updates_even_when_drift_is_allowed(self):
        self.plan["resource_changes"] = [self.drift]
        self.assertFalse(deployment_allowed(self.plan))
