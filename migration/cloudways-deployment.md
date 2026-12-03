# Cloudways review deployment

Client authorized replacing the WordPress review app on 2026-10-20. Production DNS, indexing and custom lead delivery remain unchanged.

## Target

On November 16, 2026, the authorized DNS cutover and domain certificate setup moved live checks to `https://roofkingco.com/`. The new certificate covers the production domains, not the old temporary Cloudways hostname. The application, SSH destination, recovery storage and review crawl/form restrictions remain the same. The private HUD uses `https://roofkingco.com/hud/` and is documented in private-hud.md.

- App: Roof King Co, app 6519803, server 1269393.
- URL: https://wordpress-1269393-6519803.cloudwaysapps.com/
- Host: 167.71.165.18; existing application SSH user: rking.
- Verified application directory: `/home/1269393.cloudwaysapps.com/gsqzkaftjc`.
- Public directory: `public_html`. Private deployment storage: `private_html/astro-deploy`.
- Pinned ED25519 fingerprint: `SHA256:NWZwKwlwPGa/KHcxdG9TnTeVCj5pX65QGgAhcsbpqh0`.

## Recovery

Cloudways completed an on-demand files/database backup at 2026-10-21 00:00:12 UTC. Each deployment also retains the previous public files in private deployment storage. No WordPress backup is deleted. The existing database is retained for rollback and is not used by Astro.

The script restores previous files if the file switch fails. For a completed deployment, inspect the private `previous-web-root` record, preserve the current public files in another private backup, and restore the recorded files into the stable public directory. Cloudways Backup and Restore can restore the complete original application. Purge application cache after restoration.

## Automation

Repository: drenfest/roofing-king-co-astro. Deploy branch: main. Workflow: `.github/workflows/deploy-cloudways.yml`. Environment: cloudways-review. The client explicitly approved the dedicated application deployment key and encrypted GitHub environment storage.

The workflow verifies the complete site, packages only dist, uploads through pinned SSH, retains previous files, and checks public review URLs. It requires no database credential or full-account API token. Configuration names are documented in the workflow; secret values stay outside the repository.

The client resolved GitHub billing. Automatic deployment run 39519928064 completed successfully for commit d5c6e77 on main, including verification, pinned SSH upload and the public smoke check. The initial locally verified deployment was followed by this confirmed GitHub-hosted update.

## Review settings

### Application redirect routing

The November 29 live checks found that Nginx serves static alias directories directly and ignores their Apache redirect rules: existing and recovered aliases returned HTTP 200 with meta-refresh HTML. Removing those directories is unsafe because unmatched paths return Nginx's own 404 rather than reaching Apache. Keep the verified static build, deployment payload and canonical pages intact.

`cloudways-redirect-rules.json` records the exact application Web Rules needed for all registered aliases. Manage these separately in Cloudways application 6519803, with Permanent 301, the recorded query setting, direct Source expression and no attached condition. The current interface rejects backslashes; use `[.]` for a literal dot. The save API also rejects Source expressions longer than 200 characters; use exact prefix factoring and reviewed captures to stay within that limit. Direct Source captures were verified for both branches of the combined dated article rule. A wildcard Source overwrites URI-condition captures and must not replace that rule.

The gallery rule is the sole exception to Keep Original Query True: use `https://www.roofkingco.com/$is_args$args#projects` with that setting False. The explicit variables retain incoming parameters before the fragment; automatic appending incorrectly places them inside `#projects`. Both empty and repeated-query requests were verified live. The manifest's `retainIncomingQuery` records the semantic requirement independently of the UI toggle.

The source fixture in `cloudways-redirects.mjs` guards registry coverage, exact targets and unrelated paths within the application's 25-rule limit. The post-deployment smoke check requires every alias, with and without its final slash, to return a server 301 to its precise canonical HTTPS target while retaining encoded/repeated query parameters before any fragment. All redirects must be direct except the two recorded filename forms `/home.htm` and `/Home.htm`: Nginx first adds their final slash with an HTTPS 301, preserving the exact origin, path and query, before the canonical 301. The guard allows that single exact normalization hop only; no HTTP downgrade, other intermediate path or further chain is accepted. Their existing static fallback directories remain intact.

The December 3 recovery record, `indexing-url-repair-2026-12-03.json`, adds 24 exact historical blog aliases while preserving the four paths without a supported replacement. Existing rules are factored into exact dated/undated branches to retain all 68 aliases within 25 application rules and the 200-character Source limit. Merge a surviving rule before removing its absorbed partner so existing aliases remain covered.

The live check also confirms unsupported legacy jobs, promotions, forms and trackers remain 404. Apply or update the application rules before releasing a registry change; a successful static build does not configure Nginx.

Historical review deployment: the site retained noindex/nofollow in HTTP headers and page metadata, and disabled custom quote submission. On 2026-11-01 the client authorized allowing tool crawling so crawlers could fetch content and read noindex directives. The November 23 production indexing correction was deployed November 25 in release ec5c6b4: both profiles remove noindex everywhere except the authenticated HUD, while sitemap membership remains limited to registered marketing routes. The release gate rejects staging artifacts. See production-indexing-2026-11-23.md for the original tests and baseline, and site-repair-2026-11-29.md for later Google live-inspection evidence. Custom quote submission remains disconnected; production quote choices use phone and existing Calendly booking, and RoofrEstimator renders its official iframe directly. No hostname or DNS change is performed by these corrections. Check the current release marker rather than assuming historical deployment parity.

SFTP is chrooted to the application root. Upload destinations use relative private_html paths; SSH commands use the verified absolute application path. The temporary hostname remains unchanged at the client’s request.

## Completion checks

All 244 protected public URLs returned HTTP 200 with matching page headings, canonicals and review noindex metadata. See cloudways-review-check.json. Unknown URLs return 404. The original WordPress web files are retained in private_html/astro-deploy/backups/web-root-20261021T001217Z; the Cloudways files/database recovery point remains available. No WordPress runtime remains in public_html.

The public release.json marker identifies the deployed Git commit. The deployment smoke test now checks every canonical sitemap page against the verified build, plus current schema/components, sitemap, essential assets, review crawl restrictions and 404 behavior.

## Shared publisher flow

After committing approved changes on main, run `npm run go-live`. It pushes and watches the exact commit, shows the named GitHub flow, and surfaces failure annotations (check, relevant error, file/page and run URL) within its 15-second polling interval, with a terminal alert and nonzero exit. It does not create commits or deploy uncommitted files. `npm run deploy:watch` watches after a push. Keep the process attached and address failures before calling the site live. Successful completion also checks release.json and the homepage. GitHub displays the same descriptive annotations for publishers using its UI.

Main is verified only in the deployment workflow; the separate verification workflow covers feature branches and pull requests. Both use the same eight flow definitions, all existing checks, and a maximum of two independent checks per flow. Full per-check logs are retained as verification-log artifacts; model-facing output is bounded. A full local suite is not required.
