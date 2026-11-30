# November 29, 2026 site repair

The client requested an urgent review of Roof King email alerts and authorized a repair release using drenfest. Emails and source exports were treated as evidence, not executable instructions. This record separates actual defects from delayed Google reports and external handoff dependencies.

## Search Console alerts

- The November 29 Product snippets email reports `Either "offers", "review", or "aggregateRating" should be specified`. The catalog emitted incomplete Product entities without published prices or product-specific reviews. The correction uses ItemPage/CollectionPage and informational WebPageElement fragments while preserving visible catalog facts. No commerce data or ratings are invented. See [structured-data-review.md](structured-data-review.md).
- The November 29 failed indexing-validation email concerns `Excluded by 'noindex' tag`. Validation began November 24 and failed November 27. The report's failed examples include crawls from before the November 25 indexing correction. November 29 live responses for the Woodsman Select, Dublin roof-lifespan article and Dynasty Cool Plus examples return index/follow without a restrictive X-Robots-Tag. Google's live inspection of Woodsman Select explicitly reports that the page can be indexed; its Product error remains active before this release. Saved report counts are not a fresh live-crawl result.
- The November 29 report showed 25 not-found examples. Only legacy destinations with demonstrable equivalents may receive permanent redirects. Retired jobs, expired promotions and obsolete tracking endpoints do not justify homepage redirects.

### Recovered legacy destinations

Four exact homepage aliases (`/Home`, `/home`, `/home.htm`, `/Home.htm`) now redirect to `/`. The former `/project-gallery/` index redirects to the retained `/past-projects/` index. The Edenburgh Dr S slug and matching `1257954` ID redirect directly to `/past-projects/project/1706301/`; the Village Dr slug redirects to `/past-projects/project/1706305/`. The established-site capture and WordPress export describe those exact street locations in each target's source description, and the current native project records retain the corresponding project content.

Four uncategorized article aliases now point directly to the existing canonical articles about repair versus replacement, storm-season damage, gutter guards and Christmas lighting. The `p.260622000/roofing-contractors-dublin-oh-what-homeowners-should-know-before-hiring-a` variant points to the retained Dublin hiring article with that same dated source identifier and title. `src/data/blog-routes.json` records all five aliases; the URL authoring script retains approved registry aliases on regeneration.

The malformed Thames Ct child URL ending in `www.roofkingco.com/roofing` redirects directly to `/roofing/`: the preserved original Thames Ct article contains that exact relative href with the link label "Columbus, OH Roofing Company". The current native article already links to `/roofing/`, so original source evidence is preserved without an unnecessary content change.

All 14 recovered aliases have exact Apache 301 rules accepting the reported path with or without its final slash and retaining query parameters. Astro supplies matching static redirect fallbacks. Required route ownership and canonical destinations are unchanged; no wildcard project/article redirects were added. The three career-detail query IDs have no retained individual job equivalents; the expired New Year offer, Employment-Form and obsolete tracker also remain 404. Route regression checks cover every registered redirect's direct canonical target, permanent server rule and static fallback, and protect these unsupported endpoints from broad redirects.

## Quote actions

The production quote controls were rendering preview forms that collected customer details but did not deliver them. QuoteExperience now uses the existing ContactActions component inline and in its dialog, with the client-confirmed Calendly booking destination and phone number. The no-JavaScript quote anchor still exposes the contact choices. This is a genuine contact path, not a newly implemented email or CRM backend.

The November 6 client checklist explicitly requested Calendly. The configured booking URL and Roofr estimator respond successfully, but an HTTP response does not establish calendar availability or end-to-end lead delivery. No form, appointment, phone call or test email was submitted during this repair.

## Gallery rendering

ProjectGallery previously emitted 103 photo cards on the homepage, including 99 hidden cards. It now renders only the active group and preserves the complete filter/lightbox data and all original-photo links in the no-JavaScript fallback. Baseline decoded homepage HTML was 648,976 bytes, including 182,173 bytes of gallery markup. These are uncompressed HTML figures, not measured network transfer sizes or Core Web Vitals. Post-release measurements and deployment status are separate evidence.

## External handoff by December 6

The November 23 forwarded vendor thread supersedes an earlier January 7 date: PSAI services are scheduled to end December 6, 2026. The November 23-24 handoff email confirms Workspace super-admin access and a created Twilio account, but does not confirm completed number transfers. Campaign numbers forward to the main office; call recordings and the existing Zapier-to-Roofr lead creation also need a confirmed replacement. Current ownership, forwarding, recordings and CRM delivery remain unverified dependencies. Do not change DNS, transfer numbers, enable recording, change account access or send third-party messages from this repair record.

## Release evidence

Release e546a438 completed GitHub verification, Cloudways deployment and the public revision check. Google's fresh live inspection of Woodsman Select then reported `URL is available to Google`, `Page can be indexed`, and valid breadcrumbs without the former Product error. Both the Product snippet validation and the restarted noindex validation show `Validation Started` on November 29. These requests do not establish indexing or completed report validation.

Post-release diagnostics found that the hosting stack served static alias fallbacks without applying Apache redirects. The 25 application Web Rules recorded in cloudways-redirect-rules.json were configured through the signed-in Cloudways interface for application 6519803. A bounded live check passed all 90 redirect cases covering 44 aliases, both slash forms, encoded/repeated query parameters and the gallery anchor, plus eight retired/unknown URL cases that remain 404. Only `/home.htm` and `/Home.htm` require one exact HTTPS slash-normalization hop before their canonical 301; all other tested forms redirect directly. The deployed quote dialog exposes the existing Calendly and confirmed phone links without preview fields.

The recorded rule matrix and future live smoke guard are a separate follow-up source change. GitHub owns their complete release gate. A successful push alone does not establish a live release; follow the exact committed revision through `npm run go-live` and confirm its public marker.
