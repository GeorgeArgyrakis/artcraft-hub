#!/usr/bin/env python3
"""
test_switch_api.py — Comprehensive unit tests for ArtCraft Switch API.
Covers version switching, semver sorting, admin password protection, path traversal security, and manifest aggregation.
"""

import io
import json
import os
import shutil
import tempfile
import unittest
from pathlib import Path

# Add project root to path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import switch_api


class TestSemverSorting(unittest.TestCase):
    """Test semver-aware release sorting."""

    def test_numeric_sorting(self):
        releases = [
            {"tag": "v0.2.9"},
            {"tag": "v0.2.10"},
            {"tag": "v0.1.0"},
            {"tag": "v0.17.0"},
            {"tag": "v1.0.0"},
        ]
        sorted_rels = switch_api.sorted_releases_newest_first(releases)
        tags = [r["tag"] for r in sorted_rels]
        self.assertEqual(tags, ["v1.0.0", "v0.17.0", "v0.2.10", "v0.2.9", "v0.1.0"])

    def test_without_v_prefix(self):
        releases = [{"tag": "1.2.3"}, {"tag": "1.10.0"}, {"tag": "2.0.0"}]
        sorted_rels = switch_api.sorted_releases_newest_first(releases)
        tags = [r["tag"] for r in sorted_rels]
        self.assertEqual(tags, ["2.0.0", "1.10.0", "1.2.3"])

    def test_prerelease_sorting(self):
        releases = [
            {"tag": "v1.0.0-alpha"},
            {"tag": "v1.0.0"},
            {"tag": "v1.0.0-rc1"},
            {"tag": "v1.0.0-beta.2"},
            {"tag": "v1.0.0-beta.1"},
            {"tag": "v0.9.9"},
        ]
        sorted_rels = switch_api.sorted_releases_newest_first(releases)
        tags = [r["tag"] for r in sorted_rels]
        self.assertEqual(
            tags,
            [
                "v1.0.0",
                "v1.0.0-rc1",
                "v1.0.0-beta.2",
                "v1.0.0-beta.1",
                "v1.0.0-alpha",
                "v0.9.9",
            ],
        )

    def test_empty_and_single(self):
        self.assertEqual(switch_api.sorted_releases_newest_first([]), [])
        self.assertEqual(
            switch_api.sorted_releases_newest_first([{"tag": "v1.0.0"}]),
            [{"tag": "v1.0.0"}],
        )


class TestSecurityValidation(unittest.TestCase):
    """Test validation and path traversal defenses."""

    def test_app_name_regex(self):
        valid = ["photocraft", "cadcraft", "craft-anything", "app_1", "App-2"]
        for name in valid:
            self.assertTrue(switch_api.APP_NAME_RE.fullmatch(name), f"Should be valid: {name}")

        invalid = ["../photocraft", "app/sub", "app;rm", "..", "app name", "app$"]
        for name in invalid:
            self.assertFalse(switch_api.APP_NAME_RE.fullmatch(name), f"Should be invalid: {name}")

    def test_tag_name_regex(self):
        valid = ["v1.0.0", "1.0", "beta.1", "v0.17.0-rc1", "build-123"]
        for tag in valid:
            self.assertTrue(switch_api.TAG_NAME_RE.fullmatch(tag), f"Should be valid: {tag}")

        invalid = ["../v1.0", "tag/bad", "tag;rm", "..", "tag name", "tag$"]
        for tag in invalid:
            self.assertFalse(switch_api.TAG_NAME_RE.fullmatch(tag), f"Should be invalid: {tag}")


class TestSwitchVersionWorkflow(unittest.TestCase):
    """Test atomic version switching and manifest generation on filesystem."""

    def setUp(self):
        self.test_dir = tempfile.mkdtemp(prefix="artcraft_test_")
        self.orig_target_dir = switch_api.TARGET_DIR
        self.orig_status_file = switch_api.STATUS_FILE
        self.orig_catalog_file = switch_api.CATALOG_FILE
        self.orig_local_catalog = switch_api.LOCAL_CATALOG_FILE

        switch_api.TARGET_DIR = self.test_dir
        switch_api.STATUS_FILE = Path(self.test_dir) / ".sync_status.json"
        self.catalog_file = Path(self.test_dir) / "catalog.json"
        switch_api.write_json(self.catalog_file, {})
        switch_api.CATALOG_FILE = self.catalog_file
        switch_api.LOCAL_CATALOG_FILE = self.catalog_file

        # Create mock app
        self.app_dir = Path(self.test_dir) / "photocraft"
        self.releases_dir = self.app_dir / "releases"
        self.releases_dir.mkdir(parents=True, exist_ok=True)

        (self.releases_dir / "v0.1.0").mkdir()
        (self.releases_dir / "v0.2.0").mkdir()

        # Seed initial versions.json
        switch_api.write_json(
            self.app_dir / "versions.json",
            {
                "app": "photocraft",
                "active": "v0.1.0",
                "releases": [
                    {"tag": "v0.2.0", "downloaded_at": "2026-11-01T12:00:00Z"},
                    {"tag": "v0.1.0", "downloaded_at": "2026-10-01T12:00:00Z"},
                ],
            },
        )

    def tearDown(self):
        switch_api.TARGET_DIR = self.orig_target_dir
        switch_api.STATUS_FILE = self.orig_status_file
        switch_api.CATALOG_FILE = self.orig_catalog_file
        switch_api.LOCAL_CATALOG_FILE = self.orig_local_catalog
        shutil.rmtree(self.test_dir, ignore_errors=True)

    def test_switch_version_success(self):
        # Verify OS symlink support
        test_link = Path(self.test_dir) / "test_probe_symlink"
        try:
            os.symlink("photocraft", test_link)
            test_link.unlink()
        except OSError:
            self.skipTest("Filesystem/OS does not support symlink creation without elevated privileges")

        resp, code = switch_api.switch_version("photocraft", "v0.2.0")
        self.assertEqual(code, 200)
        self.assertTrue(resp.get("ok"))
        self.assertEqual(resp.get("active"), "v0.2.0")

        # Verify active.txt
        active_txt = (self.app_dir / "active.txt").read_text(encoding="utf-8").strip()
        self.assertEqual(active_txt, "v0.2.0")

        # Verify symlink
        current_link = self.app_dir / "current"
        self.assertTrue(current_link.is_symlink())
        self.assertEqual(os.readlink(current_link), "releases/v0.2.0")

        # Verify versions.json
        versions = switch_api.read_json(self.app_dir / "versions.json")
        self.assertEqual(versions["active"], "v0.2.0")

    def test_switch_version_not_found(self):
        resp, code = switch_api.switch_version("photocraft", "v9.9.9")
        self.assertEqual(code, 404)
        self.assertFalse(resp.get("ok"))

    def test_switch_version_path_traversal(self):
        resp, code = switch_api.switch_version("..", "v0.1.0")
        self.assertEqual(code, 400)
        self.assertFalse(resp.get("ok"))

        resp, code = switch_api.switch_version("photocraft", "../v0.1.0")
        self.assertEqual(code, 400)
        self.assertFalse(resp.get("ok"))

        resp, code = switch_api.switch_version("photocraft", "..")
        self.assertEqual(code, 400)
        self.assertFalse(resp.get("ok"))

    def test_get_versions(self):
        data = switch_api.get_versions("photocraft")
        self.assertIsNotNone(data)
        self.assertEqual(data["app"], "photocraft")

        self.assertIsNone(switch_api.get_versions("nonexistent"))
        self.assertIsNone(switch_api.get_versions("../photocraft"))

    def test_get_manifest(self):
        manifest = switch_api.get_manifest()
        self.assertIn("apps", manifest)
        self.assertIn("system", manifest)
        self.assertIn("catalog", manifest)
        self.assertIn("auth_required", manifest)

        apps = manifest["apps"]
        self.assertEqual(len(apps), 1)
        self.assertEqual(apps[0]["app"], "photocraft")
        self.assertIn("icon", apps[0])
        self.assertIn("preview", apps[0])
        self.assertEqual(len(apps[0]["releases"]), 2)
        # Ensure newest first
        self.assertEqual(apps[0]["releases"][0]["tag"], "v0.2.0")

    def test_resolve_app_icon_and_preview(self):
        icons_dir = Path(self.test_dir) / "icons"
        previews_dir = Path(self.test_dir) / "previews"
        icons_dir.mkdir(parents=True, exist_ok=True)
        previews_dir.mkdir(parents=True, exist_ok=True)

        # WebP icon takes priority
        (icons_dir / "photocraft.webp").write_bytes(b"webp-data")
        (icons_dir / "photocraft.svg").write_text("<svg></svg>")
        self.assertEqual(switch_api.resolve_app_icon("photocraft"), "/icons/photocraft.webp")

        # SVG icon when webp is absent
        (icons_dir / "texturecraft.svg").write_text("<svg></svg>")
        self.assertEqual(switch_api.resolve_app_icon("texturecraft"), "/icons/texturecraft.svg")

        # None when no icon exists
        self.assertIsNone(switch_api.resolve_app_icon("solidcraft"))

        # Preview resolution
        (previews_dir / "photocraft.webp").write_bytes(b"preview-data")
        self.assertEqual(switch_api.resolve_app_preview("photocraft"), "/previews/photocraft.webp")
        self.assertIsNone(switch_api.resolve_app_preview("solidcraft"))

        # Path traversal / invalid names
        self.assertIsNone(switch_api.resolve_app_icon("../photocraft"))
        self.assertIsNone(switch_api.resolve_app_preview("../photocraft"))

    def test_get_catalog_structure(self):
        catalog = switch_api.get_catalog()
        self.assertIsInstance(catalog, dict)
        if catalog:
            for app, meta in catalog.items():
                self.assertIn("category", meta)
                self.assertIn("categoryTag", meta)


class TestCatalogManagement(unittest.TestCase):
    """Test dynamic catalog additions, visibility toggling, and data purging."""

    def setUp(self):
        self.test_dir = tempfile.mkdtemp(prefix="artcraft_cat_test_")
        self.orig_target_dir = switch_api.TARGET_DIR
        self.orig_catalog_file = switch_api.CATALOG_FILE
        self.orig_local_catalog = switch_api.LOCAL_CATALOG_FILE

        switch_api.TARGET_DIR = self.test_dir
        self.catalog_file = Path(self.test_dir) / "catalog.json"
        switch_api.CATALOG_FILE = self.catalog_file
        switch_api.LOCAL_CATALOG_FILE = self.catalog_file

        # Seed initial catalog
        switch_api.write_json(
            self.catalog_file,
            {
                "photocraft": {
                    "repo": "storytold/photocraft",
                    "num": "01",
                    "title": "PhotoCraft",
                    "category": "Graphics & Photo",
                    "categoryTag": "IMAGE EDITOR",
                    "accentColor": "#2563eb",
                    "tagline": "Photo editor",
                    "desc": "An image editor.",
                    "visible": True,
                }
            },
        )

    def tearDown(self):
        switch_api.TARGET_DIR = self.orig_target_dir
        switch_api.CATALOG_FILE = self.orig_catalog_file
        switch_api.LOCAL_CATALOG_FILE = self.orig_local_catalog
        shutil.rmtree(self.test_dir, ignore_errors=True)

    def test_add_catalog_app(self):
        meta = {
            "repo": "myorg/coolcraft",
            "title": "CoolCraft",
            "category": "3D & CAD",
            "categoryTag": "3D STUDIO",
            "accentColor": "#14b8a6",
            "tagline": "Procedural 3D",
            "desc": "A great 3D modeler.",
            "visible": True,
        }
        res, code = switch_api.add_or_update_catalog_app("coolcraft", meta)
        self.assertEqual(code, 200)
        self.assertTrue(res["ok"])
        self.assertEqual(res["app"], "coolcraft")

        # Verify saved in catalog
        catalog = switch_api.get_catalog()
        self.assertIn("coolcraft", catalog)
        self.assertEqual(catalog["coolcraft"]["title"], "CoolCraft")
        self.assertTrue(catalog["coolcraft"]["visible"])

    def test_add_catalog_app_validation(self):
        # Invalid app key
        res, code = switch_api.add_or_update_catalog_app("../badapp", {"repo": "org/repo"})
        self.assertEqual(code, 400)

        # Invalid repo
        res, code = switch_api.add_or_update_catalog_app("goodapp", {"repo": "not-a-repo"})
        self.assertEqual(code, 400)

    def test_set_app_visibility(self):
        # Toggle to false
        res, code = switch_api.set_app_visibility("photocraft", False)
        self.assertEqual(code, 200)
        self.assertFalse(res["visible"])

        catalog = switch_api.get_catalog()
        self.assertFalse(catalog["photocraft"]["visible"])

        # Toggle back to true
        res, code = switch_api.set_app_visibility("photocraft", True)
        self.assertEqual(code, 200)
        self.assertTrue(res["visible"])

        # Unknown app
        res, code = switch_api.set_app_visibility("nonexistent", True)
        self.assertEqual(code, 404)

    def test_delete_catalog_app_and_purge_data(self):
        # Create app data directory and icon
        app_dir = Path(self.test_dir) / "photocraft"
        app_dir.mkdir(parents=True, exist_ok=True)
        (app_dir / "testfile.txt").write_text("release data")

        icons_dir = Path(self.test_dir) / "icons"
        icons_dir.mkdir(parents=True, exist_ok=True)
        icon_file = icons_dir / "photocraft.svg"
        icon_file.write_text("<svg></svg>")

        # Call delete
        res, code = switch_api.delete_catalog_app("photocraft")
        self.assertEqual(code, 200)
        self.assertTrue(res["ok"])

        # Verify marked visible: false in catalog
        catalog = switch_api.get_catalog()
        self.assertFalse(catalog["photocraft"].get("visible", True))

        # Verify filesystem directory was purged
        self.assertFalse(app_dir.exists())
        self.assertFalse(icon_file.exists())

        # Verify sync is rejected for hidden/deleted app
        sync_res, sync_code = switch_api.trigger_sync("photocraft")
        self.assertEqual(sync_code, 400)
        self.assertIn("hidden", sync_res.get("error", ""))


class TestAdminPasswordProtection(unittest.TestCase):
    """Test optional ADMIN_PASSWORD authentication, verification, and timing attack protection."""

    def setUp(self):
        self.orig_env_pw = os.environ.get("ADMIN_PASSWORD")
        if "ADMIN_PASSWORD" in os.environ:
            del os.environ["ADMIN_PASSWORD"]
        switch_api.session_manager.clear()
        switch_api.rate_limiter.clear()

    def tearDown(self):
        if self.orig_env_pw is not None:
            os.environ["ADMIN_PASSWORD"] = self.orig_env_pw
        elif "ADMIN_PASSWORD" in os.environ:
            del os.environ["ADMIN_PASSWORD"]
        switch_api.session_manager.clear()
        switch_api.rate_limiter.clear()

    def test_auth_disabled_by_default(self):
        os.environ["ADMIN_PASSWORD"] = ""
        self.assertFalse(switch_api.is_auth_required())
        self.assertTrue(switch_api.verify_admin_request({}))
        self.assertTrue(switch_api.verify_admin_request({"X-Admin-Password": ""}))
        self.assertTrue(switch_api.verify_admin_request({"X-Admin-Password": "anything"}))

    def test_auth_enabled_verification(self):
        os.environ["ADMIN_PASSWORD"] = "secret123"
        self.assertTrue(switch_api.is_auth_required())

        # Correct password via X-Admin-Password
        self.assertTrue(switch_api.verify_admin_request({"X-Admin-Password": "secret123"}))

        # Correct password via Authorization: Bearer
        self.assertTrue(switch_api.verify_admin_request({"Authorization": "Bearer secret123"}))

        # Session token via cookie
        token = switch_api.session_manager.create_session()
        self.assertTrue(switch_api.verify_admin_request({"Cookie": f"artcraft_session={token}"}))

        # Missing or wrong password
        self.assertFalse(switch_api.verify_admin_request({}))
        self.assertFalse(switch_api.verify_admin_request({"X-Admin-Password": "wrong"}))
        self.assertFalse(switch_api.verify_admin_request({"Cookie": "artcraft_session=invalid_token"}))

    def test_forward_auth_sso_headers(self):
        os.environ["ADMIN_PASSWORD"] = "secret123"
        # When TRUST_FORWARD_AUTH is false or unset, SSO headers are ignored
        os.environ["TRUST_FORWARD_AUTH"] = "false"
        self.assertFalse(switch_api.verify_admin_request({"Remote-User": "admin@homelab.local"}))

        # When TRUST_FORWARD_AUTH is true, valid SSO headers authenticate request
        os.environ["TRUST_FORWARD_AUTH"] = "true"
        try:
            self.assertTrue(switch_api.verify_admin_request({"Remote-User": "admin@homelab.local"}))
            self.assertTrue(switch_api.verify_admin_request({"X-Forwarded-User": "admin"}))
            self.assertTrue(switch_api.verify_admin_request({"X-Auth-Request-User": "admin"}))
            self.assertFalse(switch_api.verify_admin_request({"Remote-User": "   "}))
            self.assertFalse(switch_api.verify_admin_request({}))
        finally:
            os.environ["TRUST_FORWARD_AUTH"] = "false"

    def test_manifest_returns_authenticated_status(self):
        os.environ["ADMIN_PASSWORD"] = "secret123"
        # Without headers
        manifest_unauth = switch_api.get_manifest({})
        self.assertIn("authenticated", manifest_unauth)
        self.assertFalse(manifest_unauth["authenticated"])

        # With admin headers
        manifest_auth = switch_api.get_manifest({"X-Admin-Password": "secret123"})
        self.assertTrue(manifest_auth["authenticated"])


class TestPasswordVerification(unittest.TestCase):
    """Test SHA-256 pre-hashed constant-time password verification."""

    def test_ascii_passwords(self):
        self.assertTrue(switch_api.verify_password("correct_horse", "correct_horse"))
        self.assertFalse(switch_api.verify_password("correct_horse", "wrong_horse"))

    def test_unicode_and_greek_passwords(self):
        # Must not raise TypeError on non-ASCII characters
        greek_pw = "μυστικός_κωδικός_123"
        self.assertTrue(switch_api.verify_password(greek_pw, greek_pw))
        self.assertFalse(switch_api.verify_password(greek_pw, "άλλος_κωδικός"))

    def test_empty_or_none(self):
        self.assertFalse(switch_api.verify_password("", "anything"))
        self.assertFalse(switch_api.verify_password("anything", ""))
        self.assertFalse(switch_api.verify_password("", ""))


class TestSessionManager(unittest.TestCase):
    """Test in-memory session token creation, expiration, and revocation."""

    def setUp(self):
        self.sm = switch_api.SessionManager(ttl=1)

    def test_create_and_validate_session(self):
        token = self.sm.create_session()
        self.assertTrue(self.sm.is_valid(token))
        self.assertFalse(self.sm.is_valid("nonexistent_token"))

    def test_session_expiration(self):
        token = self.sm.create_session()
        self.assertTrue(self.sm.is_valid(token))
        # Advance time by adjusting token expiration
        self.sm._sessions[token] = 0
        self.assertFalse(self.sm.is_valid(token))

    def test_revoke_session(self):
        token = self.sm.create_session()
        self.assertTrue(self.sm.is_valid(token))
        self.assertTrue(self.sm.revoke_session(token))
        self.assertFalse(self.sm.is_valid(token))


class TestAuthRateLimiter(unittest.TestCase):
    """Test non-blocking rate limiting and lockout behavior."""

    def setUp(self):
        self.limiter = switch_api.AuthRateLimiter(max_attempts=3, window_seconds=60, lockout_seconds=10)

    def test_rate_limiting_workflow(self):
        ip = "192.168.1.100"

        # Attempts 1 and 2: not locked
        locked, _ = self.limiter.record_failure(ip)
        self.assertFalse(locked)
        locked, _ = self.limiter.record_failure(ip)
        self.assertFalse(locked)

        # Attempt 3: triggers lockout
        locked, retry_after = self.limiter.record_failure(ip)
        self.assertTrue(locked)
        self.assertGreaterEqual(retry_after, 9)

        # Subsequent check confirms locked
        is_locked, retry_after = self.limiter.is_locked(ip)
        self.assertTrue(is_locked)
        self.assertGreaterEqual(retry_after, 1)

        # Success clears lockout
        self.limiter.record_success(ip)
        is_locked, _ = self.limiter.is_locked(ip)
        self.assertFalse(is_locked)


class TestRequestBodyValidation(unittest.TestCase):
    """Test body size caps and malformed Content-Length handling."""

    class MockHandler:
        def __init__(self, headers: dict, body: bytes):
            self.headers = headers
            self.rfile = io.BytesIO(body)

    def test_valid_body(self):
        body_bytes = b'{"app":"cad"}'
        handler = self.MockHandler({"Content-Length": str(len(body_bytes))}, body_bytes)
        payload, err = switch_api.read_request_body(handler)
        self.assertIsNone(err)
        self.assertEqual(payload, body_bytes)

    def test_body_too_large(self):
        huge_len = str(switch_api.MAX_BODY_SIZE + 1)
        handler = self.MockHandler({"Content-Length": huge_len}, b'')
        payload, err = switch_api.read_request_body(handler)
        self.assertIsNone(payload)
        self.assertIsNotNone(err)
        status, body = err
        self.assertEqual(status, 413)
        self.assertIn("Payload too large", body["error"])

    def test_invalid_content_length(self):
        handler = self.MockHandler({"Content-Length": "not-a-number"}, b'')
        payload, err = switch_api.read_request_body(handler)
        self.assertIsNone(payload)
        self.assertEqual(err[0], 400)

    def test_negative_content_length(self):
        handler = self.MockHandler({"Content-Length": "-5"}, b'')
        payload, err = switch_api.read_request_body(handler)
        self.assertIsNone(payload)
        self.assertEqual(err[0], 400)


class TestAppDiscovery(unittest.TestCase):
    """Test newly published app discovery, filtering, and catalog integration."""

    def setUp(self):
        self.test_dir = tempfile.mkdtemp(prefix="artcraft_disc_test_")
        self.orig_target_dir = switch_api.TARGET_DIR
        self.orig_status_file = switch_api.STATUS_FILE
        self.orig_catalog_file = switch_api.CATALOG_FILE
        self.orig_local_catalog = switch_api.LOCAL_CATALOG_FILE
        self.orig_discovered_file = switch_api.DISCOVERED_APPS_FILE

        switch_api.TARGET_DIR = self.test_dir
        switch_api.STATUS_FILE = Path(self.test_dir) / ".sync_status.json"
        switch_api.DISCOVERED_APPS_FILE = Path(self.test_dir) / ".discovered_apps.json"

        self.catalog_file = Path(self.test_dir) / "catalog.json"
        switch_api.write_json(self.catalog_file, {
            "photocraft": {
                "repo": "storytold/photocraft",
                "title": "PhotoCraft",
                "visible": True
            }
        })
        switch_api.CATALOG_FILE = self.catalog_file
        switch_api.LOCAL_CATALOG_FILE = self.catalog_file

    def tearDown(self):
        switch_api.TARGET_DIR = self.orig_target_dir
        switch_api.STATUS_FILE = self.orig_status_file
        switch_api.CATALOG_FILE = self.orig_catalog_file
        switch_api.LOCAL_CATALOG_FILE = self.orig_local_catalog
        switch_api.DISCOVERED_APPS_FILE = self.orig_discovered_file
        shutil.rmtree(self.test_dir, ignore_errors=True)

    def test_get_discovered_apps_when_empty(self):
        self.assertEqual(switch_api.get_discovered_apps(), [])

    def test_get_discovered_apps_filtering(self):
        # Write mock discovered apps: photocraft (already in catalog) and anicraft (new)
        mock_discovered = [
            {"app": "photocraft", "repo": "storytold/photocraft", "title": "PhotoCraft"},
            {"app": "anicraft", "repo": "storytold/anicraft", "title": "AniCraft"},
            {"app": "materialcraft", "repo": "storytold/materialcraft", "title": "MaterialCraft"},
        ]
        switch_api.write_json(switch_api.DISCOVERED_APPS_FILE, mock_discovered)

        apps = switch_api.get_discovered_apps()
        app_names = [a["app"] for a in apps]
        self.assertNotIn("photocraft", app_names)
        self.assertIn("anicraft", app_names)
        self.assertIn("materialcraft", app_names)
        self.assertEqual(len(apps), 2)

    def test_status_and_manifest_include_discovered(self):
        mock_discovered = [
            {"app": "anicraft", "repo": "storytold/anicraft", "title": "AniCraft"}
        ]
        switch_api.write_json(switch_api.DISCOVERED_APPS_FILE, mock_discovered)

        status = switch_api.get_status()
        self.assertIn("discovered_apps", status)
        self.assertEqual(status["discovered_count"], 1)

        manifest = switch_api.get_manifest()
        self.assertIn("discovered_apps", manifest)
        self.assertEqual(len(manifest["discovered_apps"]), 1)
        self.assertEqual(manifest["discovered_apps"][0]["app"], "anicraft")

    def test_status_reports_rate_limited(self):
        switch_api.write_json(switch_api.STATUS_FILE, {
            "status": "idle",
            "last_success": False,
            "rate_limited": True,
            "last_error": "GitHub API rate limit exceeded (60 req/hr). Set GITHUB_TOKEN in docker-compose.yml to raise limit to 5,000 req/hr."
        })
        status = switch_api.get_status()
        self.assertTrue(status.get("rate_limited"))
        self.assertIn("rate limit exceeded", status.get("last_error", ""))
        self.assertFalse(status.get("last_success"))

    def test_add_catalog_app_cleans_discovered(self):
        mock_discovered = [
            {"app": "anicraft", "repo": "storytold/anicraft", "title": "AniCraft"},
            {"app": "materialcraft", "repo": "storytold/materialcraft", "title": "MaterialCraft"},
        ]
        switch_api.write_json(switch_api.DISCOVERED_APPS_FILE, mock_discovered)

        # Add anicraft to catalog
        resp, code = switch_api.add_or_update_catalog_app("anicraft", {
            "repo": "storytold/anicraft",
            "title": "AniCraft",
            "category": "Graphics & Photo"
        })
        self.assertEqual(code, 200)

        # Check discovered apps now only has materialcraft
        remaining = switch_api.get_discovered_apps()
        remaining_names = [a["app"] for a in remaining]
        self.assertEqual(remaining_names, ["materialcraft"])

        # Also check file content directly
        on_disk = switch_api.read_json(switch_api.DISCOVERED_APPS_FILE)
        self.assertEqual([a["app"] for a in on_disk], ["materialcraft"])

    def test_discover_upstream_skips_non_web_ready_apps_and_includes_web_ready(self):
        from unittest.mock import patch, MagicMock
        mock_html = '<link rel="preload" href="/images/apps/anicraft/icon.webp" as="image"/><link rel="preload" href="/images/apps/materialcraft/icon.webp" as="image"/>'

        def mock_web_ready(slug):
            return slug == "materialcraft"

        with patch("urllib.request.urlopen") as mock_urlopen, \
             patch("switch_api.check_upstream_web_ready", side_effect=mock_web_ready):
            mock_resp = MagicMock()
            mock_resp.read.return_value = mock_html.encode("utf-8")
            mock_resp.__enter__.return_value = mock_resp
            mock_urlopen.return_value = mock_resp

            discovered = switch_api.discover_upstream_apps()
            disc_slugs = [d["app"] for d in discovered]

            # materialcraft is web-ready -> included in discovered
            self.assertIn("materialcraft", disc_slugs)
            # anicraft lacks web build -> automatically skipped
            self.assertNotIn("anicraft", disc_slugs)

    def test_catalog_merging_bundled_and_user_overrides(self):
        master_content = {
            "photocraft": {
                "repo": "storytold/photocraft",
                "title": "PhotoCraft Master",
                "category": "Graphics & Photo",
                "accentColor": "#2563eb",
            },
            "vectorcraft": {
                "repo": "storytold/vectorcraft",
                "title": "VectorCraft",
                "category": "Vector & Design",
            }
        }
        user_content = {
            "photocraft": {
                "title": "PhotoCraft Custom",
                "accentColor": "#ff0000",
            },
            "customcraft": {
                "repo": "user/customcraft",
                "title": "CustomCraft",
                "category": "3D & CAD",
            }
        }

        with tempfile.TemporaryDirectory() as tmp_dir:
            master_file = Path(tmp_dir) / "bundled.json"
            user_file = Path(tmp_dir) / "user.json"
            switch_api.write_json(master_file, master_content)
            switch_api.write_json(user_file, user_content)

            orig_bundled = switch_api.BUNDLED_CATALOG_FILE
            orig_user = switch_api.CATALOG_FILE
            try:
                switch_api.BUNDLED_CATALOG_FILE = master_file
                switch_api.CATALOG_FILE = user_file

                combined = switch_api.get_catalog()

                # Bundled vectorcraft is preserved
                self.assertIn("vectorcraft", combined)
                self.assertEqual(combined["vectorcraft"]["title"], "VectorCraft")

                # User customcraft is merged in
                self.assertIn("customcraft", combined)
                self.assertEqual(combined["customcraft"]["title"], "CustomCraft")

                # User overrides on photocraft take precedence while preserving untouched default fields (repo)
                self.assertIn("photocraft", combined)
                self.assertEqual(combined["photocraft"]["title"], "PhotoCraft Custom")
                self.assertEqual(combined["photocraft"]["accentColor"], "#ff0000")
                self.assertEqual(combined["photocraft"]["repo"], "storytold/photocraft")
            finally:
                switch_api.BUNDLED_CATALOG_FILE = orig_bundled
                switch_api.CATALOG_FILE = orig_user

    def test_upstream_web_ready_dynamic_detection(self):
        import urllib.error
        from unittest.mock import patch, MagicMock

        # When AniCraft only has desktop assets, webReady is False
        desktop_only_json = json.dumps({"assets": [{"name": "anicraft-0.2.1.AppImage"}]}).encode("utf-8")
        with patch("urllib.request.urlopen") as mock_urlopen:
            mock_resp = MagicMock()
            mock_resp.read.return_value = desktop_only_json
            mock_resp.__enter__.return_value = mock_resp
            mock_urlopen.return_value = mock_resp
            self.assertFalse(switch_api.check_upstream_web_ready("anicraft"))

        # When AniCraft later publishes a WebAssembly asset, webReady dynamically becomes True
        wasm_ready_json = json.dumps({"assets": [{"name": "anicraft-web-0.3.0.zip"}]}).encode("utf-8")
        with patch("urllib.request.urlopen") as mock_urlopen:
            mock_resp = MagicMock()
            mock_resp.read.return_value = wasm_ready_json
            mock_resp.__enter__.return_value = mock_resp
            mock_urlopen.return_value = mock_resp
            self.assertTrue(switch_api.check_upstream_web_ready("anicraft"))

        # Works generically for ANY app (e.g. voxelcraft)
        # 1. Desktop only
        voxel_desktop = json.dumps({"assets": [{"name": "voxelcraft-linux.tar.gz"}, {"name": "voxelcraft.exe"}]}).encode("utf-8")
        with patch("urllib.request.urlopen") as mock_urlopen:
            mock_resp = MagicMock()
            mock_resp.read.return_value = voxel_desktop
            mock_resp.__enter__.return_value = mock_resp
            mock_urlopen.return_value = mock_resp
            self.assertFalse(switch_api.check_upstream_web_ready("voxelcraft"))

        # 2. WASM zip available
        voxel_wasm = json.dumps({"assets": [{"name": "voxelcraft-web-v1.0.zip"}]}).encode("utf-8")
        with patch("urllib.request.urlopen") as mock_urlopen:
            mock_resp = MagicMock()
            mock_resp.read.return_value = voxel_wasm
            mock_resp.__enter__.return_value = mock_resp
            mock_urlopen.return_value = mock_resp
            self.assertTrue(switch_api.check_upstream_web_ready("voxelcraft"))

        # 3. Empty assets list
        with patch("urllib.request.urlopen") as mock_urlopen:
            mock_resp = MagicMock()
            mock_resp.read.return_value = b'{"assets": []}'
            mock_resp.__enter__.return_value = mock_resp
            mock_urlopen.return_value = mock_resp
            self.assertFalse(switch_api.check_upstream_web_ready("voxelcraft"))

        # 4. API error / timeout / rate-limit must safely return False
        with patch("urllib.request.urlopen", side_effect=OSError("timed out")):
            self.assertFalse(switch_api.check_upstream_web_ready("anicraft"))

        # 5. HTTP 404 Not Found (no releases yet upstream)
        with patch("urllib.request.urlopen", side_effect=urllib.error.HTTPError("url", 404, "Not Found", None, None)):
            self.assertFalse(switch_api.check_upstream_web_ready("unknowncraft"))

    def test_get_discovered_apps_skips_non_web_ready(self):
        mock_discovered = [
            {"app": "anicraft", "repo": "storytold/anicraft", "title": "AniCraft", "webReady": False},
            {"app": "materialcraft", "repo": "storytold/materialcraft", "title": "MaterialCraft", "webReady": True},
        ]
        switch_api.write_json(switch_api.DISCOVERED_APPS_FILE, mock_discovered)

        apps = switch_api.get_discovered_apps()
        self.assertEqual([a["app"] for a in apps], ["materialcraft"])


class TestSecurityAndConcurrency(unittest.TestCase):
    """Test proxy spoofing defense, bounded memory, and catalog management edge cases."""

    def test_client_ip_trusted_vs_untrusted_proxy(self):
        class MockHandler:
            def __init__(self, client_ip: str, forwarded_for: str = ""):
                self.client_address = (client_ip, 12345)
                self.headers = {"X-Forwarded-For": forwarded_for} if forwarded_for else {}

        # Untrusted direct peer connecting with spoofed header
        untrusted = MockHandler("203.0.113.5", "198.51.100.1")
        self.assertEqual(switch_api.get_client_ip(untrusted), "203.0.113.5")

        # Trusted localhost peer connecting with X-Forwarded-For
        trusted = MockHandler("127.0.0.1", "198.51.100.1, 10.0.0.1")
        self.assertEqual(switch_api.get_client_ip(trusted), "198.51.100.1")

    def test_rate_limiter_bounded_memory(self):
        limiter = switch_api.AuthRateLimiter(max_attempts=3, window_seconds=60, max_tracked_ips=10)
        for i in range(25):
            limiter.record_failure(f"192.168.1.{i}")
        self.assertLessEqual(len(limiter._failures), 10)

    def test_session_manager_bounded_memory(self):
        mgr = switch_api.SessionManager(ttl=3600, max_sessions=5)
        tokens = []
        for _ in range(10):
            tokens.append(mgr.create_session())
        self.assertLessEqual(len(mgr._sessions), 5)
        # Most recent session must be valid
        self.assertTrue(mgr.is_valid(tokens[-1]))
        # First session should have been evicted
        self.assertFalse(mgr.is_valid(tokens[0]))

    def test_num_allocation_avoids_duplicate_after_deletion(self):
        test_dir = tempfile.mkdtemp(prefix="artcraft_num_test_")
        orig_target = switch_api.TARGET_DIR
        orig_cat = switch_api.CATALOG_FILE
        orig_local = switch_api.LOCAL_CATALOG_FILE
        try:
            switch_api.TARGET_DIR = test_dir
            cat_file = Path(test_dir) / "catalog.json"
            switch_api.CATALOG_FILE = cat_file
            switch_api.LOCAL_CATALOG_FILE = cat_file

            # Seed catalog with 3 apps: 01, 02, 03
            catalog = {
                "app1": {"repo": "storytold/app1", "num": "01"},
                "app2": {"repo": "storytold/app2", "num": "02"},
                "app3": {"repo": "storytold/app3", "num": "03"},
            }
            switch_api.write_json(cat_file, catalog)

            # Delete app2 (leaving 01 and 03; len == 2)
            switch_api.delete_catalog_app("app2")

            # Add app4; num must be 04, not 03!
            resp, code = switch_api.add_or_update_catalog_app("app4", {"repo": "storytold/app4"})
            self.assertEqual(code, 200)
            self.assertEqual(resp["entry"]["num"], "04")
        finally:
            switch_api.TARGET_DIR = orig_target
            switch_api.CATALOG_FILE = orig_cat
            switch_api.LOCAL_CATALOG_FILE = orig_local
            shutil.rmtree(test_dir, ignore_errors=True)

    def test_delete_catalog_app_purges_webp_assets(self):
        test_dir = tempfile.mkdtemp(prefix="artcraft_purge_test_")
        orig_target = switch_api.TARGET_DIR
        orig_cat = switch_api.CATALOG_FILE
        orig_local = switch_api.LOCAL_CATALOG_FILE
        try:
            switch_api.TARGET_DIR = test_dir
            cat_file = Path(test_dir) / "catalog.json"
            switch_api.CATALOG_FILE = cat_file
            switch_api.LOCAL_CATALOG_FILE = cat_file

            switch_api.write_json(cat_file, {"app1": {"repo": "storytold/app1"}})
            icons_dir = Path(test_dir) / "icons"
            previews_dir = Path(test_dir) / "previews"
            icons_dir.mkdir(parents=True, exist_ok=True)
            previews_dir.mkdir(parents=True, exist_ok=True)

            svg_icon = icons_dir / "app1.svg"
            webp_icon = icons_dir / "app1.webp"
            webp_preview = previews_dir / "app1.webp"

            svg_icon.write_text("<svg></svg>", encoding="utf-8")
            webp_icon.write_bytes(b"RIFFWEBP")
            webp_preview.write_bytes(b"RIFFWEBP")

            self.assertTrue(svg_icon.is_file())
            self.assertTrue(webp_icon.is_file())
            self.assertTrue(webp_preview.is_file())

            resp, code = switch_api.delete_catalog_app("app1")
            self.assertEqual(code, 200)

            self.assertFalse(svg_icon.exists())
            self.assertFalse(webp_icon.exists())
            self.assertFalse(webp_preview.exists())
        finally:
            switch_api.TARGET_DIR = orig_target
            switch_api.CATALOG_FILE = orig_cat
            switch_api.LOCAL_CATALOG_FILE = orig_local
            shutil.rmtree(test_dir, ignore_errors=True)


class TestHardeningAndTargetedSync(unittest.TestCase):
    """Test HTTPS detection, CORS restrictions, and targeted single-app sync invocation."""

    def test_is_https_request(self):
        self.assertTrue(switch_api.is_https_request({"X-Forwarded-Proto": "https"}))
        self.assertTrue(switch_api.is_https_request({"X-Forwarded-Proto": "HTTPS"}))
        self.assertFalse(switch_api.is_https_request({"X-Forwarded-Proto": "http"}))
        self.assertFalse(switch_api.is_https_request({}))
        self.assertFalse(switch_api.is_https_request(None))

    def test_cors_headers_configurable(self):
        # Default: no CORS origin allowed
        orig_cors = os.environ.get("CORS_ORIGIN")
        try:
            if "CORS_ORIGIN" in os.environ:
                del os.environ["CORS_ORIGIN"]
            switch_api.CORS_ORIGIN = ""
            h_none = switch_api.get_cors_headers("https://malicious.com")
            self.assertNotIn("Access-Control-Allow-Origin", h_none)

            # Specific allowed origin
            os.environ["CORS_ORIGIN"] = "https://hub.example.com"
            h_allowed = switch_api.get_cors_headers("https://hub.example.com")
            self.assertEqual(h_allowed.get("Access-Control-Allow-Origin"), "https://hub.example.com")

            h_denied = switch_api.get_cors_headers("https://evil.com")
            self.assertNotIn("Access-Control-Allow-Origin", h_denied)

            # Wildcard
            os.environ["CORS_ORIGIN"] = "*"
            h_wild = switch_api.get_cors_headers("https://anywhere.com")
            self.assertEqual(h_wild.get("Access-Control-Allow-Origin"), "https://anywhere.com")
        finally:
            if orig_cors is not None:
                os.environ["CORS_ORIGIN"] = orig_cors
            elif "CORS_ORIGIN" in os.environ:
                del os.environ["CORS_ORIGIN"]
            switch_api.CORS_ORIGIN = ""

    def test_trigger_sync_passes_app_key(self):
        from unittest.mock import patch, MagicMock

        fake_script = tempfile.NamedTemporaryFile(delete=False)
        fake_script.close()
        orig_script = switch_api.SYNC_SCRIPT_PATH
        switch_api.SYNC_SCRIPT_PATH = Path(fake_script.name)

        try:
            # With app_key
            with patch("subprocess.Popen") as mock_popen:
                mock_proc = MagicMock()
                mock_proc.pid = 99999
                mock_popen.return_value = mock_proc

                body, status = switch_api.trigger_sync("anicraft")
                self.assertEqual(status, 200)
                self.assertTrue(body.get("ok"))
                self.assertEqual(body.get("pid"), 99999)
                cmd = mock_popen.call_args[0][0]
                self.assertIn("anicraft", cmd)

            # Global sync (no app_key)
            with patch("subprocess.Popen") as mock_popen:
                mock_proc = MagicMock()
                mock_proc.pid = 88888
                mock_popen.return_value = mock_proc

                body, status = switch_api.trigger_sync()
                self.assertEqual(status, 200)
                self.assertTrue(body.get("ok"))
                self.assertEqual(body.get("pid"), 88888)
                cmd = mock_popen.call_args[0][0]
                self.assertNotIn("anicraft", cmd)
        finally:
            switch_api.SYNC_SCRIPT_PATH = orig_script
            try:
                os.unlink(fake_script.name)
            except OSError:
                pass


if __name__ == "__main__":
    unittest.main()
