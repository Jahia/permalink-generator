# Permalink Generator

[![Jahia 8.2.3.11+](https://img.shields.io/badge/Jahia-8.2.3.11%2B-blue)](https://www.jahia.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Jahia Store](https://img.shields.io/badge/Jahia%20Store-permalink--generator-brightgreen)](https://store.jahia.com/contents/modules-repository/org/jahiacommunity/modules/permalink-generator.html)

Automatically generates and maintains permanent vanity URLs for Jahia pages and displayable content. Module-generated vanities are tagged with `jmix:permalinkGenerated` to distinguish them from manually-set ones, enabling coexistence of automatic and editorial URL strategies.

- [Background](#background)
- [For editors](#for-editors)
- [For site administrators](#for-site-administrators)
- [For system administrators](#for-system-administrators)
- [For developers](#for-developers)
- [Changelog](CHANGELOG.md)

---

## Background

A website has a life of its own. Pages are created, renamed, moved, and restructured as content evolves. Without intervention, every one of those changes produces a broken URL somewhere — a 404 for content that still exists, just at a different address.

The core idea behind this module is that the URL of a page should be derived from its title, kept consistent with SEO best practices (lowercase, hyphenated slugs), and — critically — *maintained automatically* as the site evolves. Editors should never have to think about vanity URLs. They should just exist and stay correct.

Early versions handled creation only: a vanity URL was generated when a page was first given a title. Renames, moves, and tree restructures were not handled, leaving stale URLs behind. Version 2.0 closes that gap: every lifecycle event (rename, move, delete, copy) is now handled, and a full admin panel lets site administrators audit and control the state of all vanity URLs across the site.

The module also handles a particularly interesting edge case: **manual vanities propagate to children automatically**. If an editor explicitly sets a page's vanity URL to `/blog`, all pages under that section will inherit `/blog` as their prefix — even if the page sits at a different level in the actual JCR tree. This creates a hybrid model where manual editorial decisions coexist with automatic generation: the module respects and builds on what editors choose, rather than overriding it.

---

## For editors

### What this module does

Every page automatically gets a permanent URL (a *vanity URL*) derived from its title. A page titled **Our Products** gets `/our-products`. A child page **Cloud Solutions** under it gets `/our-products/cloud-solutions`. Non-default languages are prefixed: `/fr/nos-produits/solutions-cloud`.

### When you rename a page

The module creates a new vanity for the new title. The old vanity is kept as a redirect — existing links and bookmarks continue to work.

### When you move a page

The slug is preserved; only the path prefix changes. All child pages are updated automatically. Old vanities become redirects.

### Manual vanity URLs (SMART mode)

If you manually set a vanity URL in the SEO tab, the module never overwrites it. When the page is renamed or moved, the module updates the URL prefix but keeps your slug.

> Example: you set `/promo-2024`. After moving the page under `/events/`, it becomes `/events/promo-2024` — your slug is preserved.

### FORCE mode

In **FORCE** mode the module replaces all vanities, including manually-set ones. Your manual vanity is demoted to a redirect.

---

## For site administrators

### Admin panel

**Administration → Sites → *your site* → Permalink Generator**

The entry shows on the sites where the module is enabled, for the users who have the `siteAdminPermalinkGenerator` permission on the site. **Save** and **Cancel** at the top of the page apply to the mode and the excluded paths. The audit and the regeneration below use the saved excluded paths.

### Modes

| Mode | Behaviour |
|---|---|
| **SMART** (default) | Never overwrites manually-set vanities. Updates their prefix on rename/move; preserves the editor's slug. |
| **FORCE** | Always applies the computed URL. Manual vanities are replaced and kept as redirects. |

Use **FORCE** when launching a new site or after a planned SEO migration.

### Excluded paths

JCR paths (one per line) — the module skips these subtrees entirely. To exclude a single page without touching the site list, add the `jmix:permalinkExcluded` mixin to the page in Content Editor.

### Missing Permalink Audit

Generates vanity URLs in bulk for pages that don't have one yet — useful after enabling the module on an existing site.

1. Enter a JCR path to scan (defaults to the site root).
2. Click **Scan** — pages with missing vanities are listed per language.
3. Select languages one by one, by page (first column) or by language (column header).
4. Click **Generate permalinks**.

Home pages are listed but cannot be selected.

### Force Regeneration

Replaces stale or manual vanities across the site.

1. Click **Scan All Pages** — a preview shows exactly which URLs would change before writing anything.
2. Review:
   - **Stale** — computed URL differs from what's stored.
   - **Manual** — manually-set vanity present (replaced only in FORCE mode or with force=true).
   - **Missing** — no active default vanity exists.
3. Deselect rows to keep, click **Regenerate selected**, confirm in the modal.

On rename, move, and regeneration the old vanities are kept as active redirects — those existing links do not 404. (Deleting a page is the exception: its vanity is deactivated and the old URL 404s, since there is no live target to redirect to — see *Vanity lifecycle* below.)

**Include excluded paths** — bypasses the site's excluded-paths list for this operation.

---

## For system administrators

### Requirements

- Jahia 8.2.3.11+
- `app-shell` module 4.1.0 or later. Jahia 8.2.3.x ships an older version: install it from the [Jahia Store](https://store.jahia.com/contents/modules-repository/org/jahia/modules/app-shell.html) first, or the module does not start
- `seo` and `graphql-dxm-provider` modules (Jahia built-in)

### Installation

Install from the Jahia Store or follow the [module installation guide](https://academy.jahia.com/training-kb/tutorials/administrators/installing-a-module).

Enabling the module on a site does **not** auto-generate vanities for existing pages. Use the Missing Permalink Audit to generate them.

### Permissions

The admin panel and the `generatePermalinks` action endpoint both require the `siteAdminPermalinkGenerator` permission on the site. Assign via Roles Manager. Users also must be authenticated; unauthenticated requests are rejected.

### Logging

Logger: `org.jahiacommunity.modules.permalinkgenerator`

`DEBUG` — per-node processing detail. `INFO` — operation counts.

### Performance

- Events are processed asynchronously by Drools; heavy imports may queue many events.
- The action endpoint processes nodes sequentially. For large trees, use the audit panel with pagination rather than selecting all nodes at once.

---

## For developers

### Module structure

```
src/main/java/.../
  action/GeneratePermalinksAction.java    — POST *.generatePermalinks.do
  services/PermalinkGeneratorService.java — core logic (Spring bean)
  rules/PermalinkModuleGlobalObject.java  — Drools global registration

src/main/resources/
  META-INF/definitions.cnd               — JCR node types and mixins
  META-INF/rules.drl / rules.dsl         — Drools event rules

src/javascript/                          — administration page (React, Moonstone, Vite module federation)
  init.js                                — entry point loaded by app-shell
  locales/                               — texts of the page (de, en, es, fr, it, pt)
  PermalinkGenerator/register.jsx        — admin route `permalinkGeneratorSettings`
  PermalinkGenerator/PermalinkGenerator.jsx — settings, Save and Cancel
  PermalinkGenerator/components/         — AuditPanel, RegenPanel and their parts
  PermalinkGenerator/utils/              — scan, generation, call of the action

tests/                                   — @jahia/cypress integration tests
```

### JCR types

| Type | Purpose |
|---|---|
| `jmix:permalinkGenerated` | Mixin on a vanity URL node — marks it as module-managed. Absence = manual. |
| `jmix:permalinkGeneratorSettings` | Site-level settings (`j:permalinkGeneratorMode`, `j:excludedPaths`). |
| `jmix:permalinkExcluded` | Page-level — module skips this node and descendants. |
| `jnt:permalinkGeneratorSiteSettings` | No longer used. Kept for the templates that versions up to 2.0.3 imported. |

### Drools rules (`rules.drl`)

| Rule | Trigger | Action |
|---|---|---|
| Create or update on title set | `jcr:title` written | Recompute vanity for node + language |
| Recreate on node move | Node moved | Recompute vanities for node + descendants |
| Clean on node deletion | Node deleted | Remove/deactivate vanities |
| Strip on page copy | Top copy created | Remove `jmix:permalinkGenerated` from copy |
| Mark as manual on URL edit | `j:url` written on vanity node | Remove `jmix:permalinkGenerated` mixin |

### URL construction

1. Skip: home page, non-displayable, `jmix:permalinkExcluded`, excluded path.
2. Slugify `jcr:title` (or node name if no title): lowercase, accents stripped, spaces→hyphens.
3. If parent has active default vanity → `{parent_vanity}/{slug}`.
4. Else → rebuild prefix from slugified ancestor titles.
5. If language ≠ site default → prepend `/{lang}`.
6. Resolve conflicts: append `-2`, `-3`, … up to 10 attempts.

### Vanity lifecycle

| Event | Auto-generated vanity | Manual vanity (SMART) |
|---|---|---|
| Title change | Removed; new one created | Prefix updated, slug preserved |
| Page move | Removed; new one created (slug preserved) | Prefix updated, slug preserved |
| Page copy | Stripped from copy | Untouched |
| Page delete | Deactivated (`j:active=false`, `j:default=false`) — old URL returns 404 | Untouched |

On **rename and move** the content still exists at a new path, so published auto-generated vanities are kept as active redirects (`j:active=true`) — existing links keep working. On **delete** there is no live target to redirect to, so the vanity is fully deactivated (`j:active=false` and `j:default=false`) and its old URL returns 404. This is intentional: a redirect to a removed page would be a dangling mapping.

### `GeneratePermalinksAction` — action endpoint

Requires authentication and the `siteAdminPermalinkGenerator` permission.

```
POST /cms/render/default/{language}/sites/{siteKey}.generatePermalinks.do
```

Request format:
```
Content-Type: application/x-www-form-urlencoded
X-Requested-With: XMLHttpRequest

nodeIds[]=<uuid>&languages[]=en[&languages[]=fr]
  [&preview=true]         — JSON preview, no writes
  [&bypassExcluded=true]  — ignore excluded-paths config
  [&force=true]           — override SMART-mode and idempotency check
```

Response (non-preview):
```json
{
  "results": [
    { "uuid": "…", "path": "…", "language": "en",
      "action": "created|promoted|already_correct",
      "url": "/new-url", "oldUrl": "/old-url" }
  ]
}
```

### SMART mode internals

`hasManualActiveDefaultVanity(node, lang)` returns true when an active+default vanity exists with **no** `jmix:permalinkGenerated` mixin. When true and `forceRegen == false`, the node is skipped. On cascade (rename/move of parent), manual vanities on children receive a prefix-only update — the slug after the last `/` is preserved.

### Authorization

The `GeneratePermalinksAction` endpoint requires:
- Authenticated user (via session cookie or JWT)
- `siteAdminPermalinkGenerator` permission on the target site

Both checks are enforced in the action's `activate()` method via `setRequiredPermission()` and `setRequireAuthenticatedUser(true)`.

### Building

```bash
mvn clean install   # also builds the page, with its own Node.js and Yarn
```

To work on the page alone:

```bash
yarn install
yarn build          # → src/main/resources/javascript (not committed)
yarn test           # unit tests (Vitest)
yarn lint
```

### Tests

See [tests/README.md](tests/README.md).
