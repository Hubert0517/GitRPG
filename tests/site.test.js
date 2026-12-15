import test from "node:test";
import assert from "node:assert/strict";
import { siteZone } from "../src/site.js";

test("site zone classification does not assume unverified repository identity", () => {
  assert.equal(siteZone("/"), "dashboard");
  assert.equal(siteZone("/trending"), "explore");
  assert.equal(siteZone("/search"), "search");
  assert.equal(siteZone("/notifications"), "notifications");
  assert.equal(siteZone("/settings/profile"), "settings");
  assert.equal(siteZone("/login"), "auth");
  assert.equal(siteZone("/person/repo/actions"), "general");
  assert.equal(siteZone("/person/repo/actions", { slug: "person/repo", view: "actions" }), "actions");
  assert.equal(siteZone("/person/repo/pull/2", { slug: "person/repo", view: "pull" }), "pulls");
  assert.equal(siteZone("/person/repo", { slug: "person/repo" }), "archive");
  assert.equal(siteZone("/person", { type: "profile" }), "profile");
});

test("native repository insights aliases and authentication take precedence", () => {
  for (const view of ["pulse", "graphs", "network", "community"]) {
    assert.equal(siteZone("/person/repo/" + view, { slug: "person/repo", view }), "insights");
  }
  for (const path of ["/login", "/sessions/two-factor", "/password_reset", "/oauth/authorize"]) {
    assert.equal(siteZone(path, { slug: "fake/repo", view: "actions" }), "auth");
  }
});
