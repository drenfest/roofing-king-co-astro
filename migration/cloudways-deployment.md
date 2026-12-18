# Cloudways review deployment

Client authorized replacing the WordPress review app on 2026-10-20. Production DNS, indexing and custom lead delivery remain unchanged.

## Target

On November 16, 2026, the authorized DNS cutover and domain certificate setup moved live checks to `https://roofkingco.com/`. The new certificate covers the production domains, not the old temporary Cloudways hostname. The application, SSH destination, recovery storage and review crawl/form restrictions remain the same.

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

Hybrid uses Apache. Edit migration/route-redirects.json for exact path redirects. The build generates HTTPS www rules in dist/.htaccess before the directory and hostname rules. Keep paths rooted and slash-terminated. The calculator retains its local preview. The previous Cloudways Web Rules record is historical only. Verify redirects with and without trailing slashes, encoded and repeated query parameters and the gallery fragment. Keep unsupported URLs as 404s.

The deployment excludes the retired dashboard, disconnects its managed refresh job and moves its runtime into private deployment backups. Never restore an old dashboard web root without reviewing its private dependencies.

Historical review deployment: the site retained noindex/nofollow in HTTP headers and page metadata, and disabled custom quote submission. On 2026-11-01 the client authorized allowing tool crawling so crawlers could fetch content and read noindex directives. The November 23 production indexing correction was deployed November 25 in release ec5c6b4: both profiles remove noindex from public pages, while sitemap membership remains limited to registered marketing routes. The release gate rejects staging artifacts. See production-indexing-2026-11-23.md for the original tests and baseline, and site-repair-2026-11-29.md for later Google live-inspection evidence. Custom quote submission remains disconnected; production quote choices use phone and existing Calendly booking, and RoofrEstimator renders its official iframe directly. No hostname or DNS change is performed by these corrections. Check the current release marker rather than assuming historical deployment parity.

SFTP is chrooted to the application root. Upload destinations use relative private_html paths; SSH commands use the verified absolute application path. The temporary hostname remains unchanged at the client’s request.

## Completion checks

All 244 protected public URLs returned HTTP 200 with matching page headings, canonicals and review noindex metadata. See cloudways-review-check.json. Unknown URLs return 404. The original WordPress web files are retained in private_html/astro-deploy/backups/web-root-20261021T001217Z; the Cloudways files/database recovery point remains available. No WordPress runtime remains in public_html.

The public release.json marker identifies the deployed Git commit. The deployment smoke test now checks every canonical sitemap page against the verified build, plus current schema/components, sitemap, essential assets, review crawl restrictions and 404 behavior.

## Shared publisher flow

After committing approved changes on main, run `npm run go-live`. It pushes and watches the exact commit, shows the named GitHub flow, and surfaces failure annotations (check, relevant error, file/page and run URL) within its 15-second polling interval, with a terminal alert and nonzero exit. It does not create commits or deploy uncommitted files. `npm run deploy:watch` watches after a push. Keep the process attached and address failures before calling the site live. Successful completion also checks release.json and the homepage. GitHub displays the same descriptive annotations for publishers using its UI.

Main is verified only in the deployment workflow; the separate verification workflow covers feature branches and pull requests. Both use the same eight flow definitions, all existing checks, and a maximum of two independent checks per flow. Full per-check logs are retained as verification-log artifacts; model-facing output is bounded. A full local suite is not required.
