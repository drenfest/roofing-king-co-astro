# Roof King analytics and conversion tracking — December 8, 2026

Account: Roof King (240314097). Existing property: Roof King & Restoration (330885746).
Existing stream: 4043809555; measurement ID G-G1SVVJK911. Stream renamed Roof King Website and URL corrected from royalty.roofkingco.com to https://www.roofkingco.com. No new property or history reset.

## Events and meaning

- page_view, session/engagement defaults: Google tag; production build and production hostname only, excluding /hud/.
- generate_lead: confirmed inspection booking from the official Calendly widget, verified exact origin and iframe source, deduplicated per booking in memory and session storage. GA4 key event, once per event, no assigned monetary value.
- phone_click, email_click: contact intent only, GA4 key events once per session with no assigned monetary value. They do not establish a completed call, delivered email or qualified lead.
- booking_click, booking_open, booking_view, booking_time_selected, booking_close, booking_load_error: scheduling funnel; external fallback clicks do not count as scheduled bookings.
- quote_open: quote/contact CTA click, not form submission.
- estimator_view, estimator_open: Roofr visibility or external opening, not calculator completion or delivered lead. No guessed cross-origin messages.
- content_view, product_view, product_color_select, select_content, navigation_click: content/product engagement.
- file_download, review_click, social_click, directions_click, outbound_click: supported link interactions, no contact values.
- scroll_depth: 25/50/75/90 percent, once each per page. engaged_read: 30/60/120 seconds of visible-page time.
- section_view, gallery_open, filter_select, search_used, faq_open, comparison_interact: engagement; no search terms or free-text form data.

Automatic scroll/outbound/search/download events are disabled in the stream to avoid duplication and raw query capture. Automatic page views and video engagement remain enabled; automatic form tracking remains off. Existing legacy key events are preserved. No fabricated purchases/revenue, CRM acceptance or form-delivery conversions are emitted.

## Privacy and delivery

URL collection strips fragments and non-campaign query keys; campaign values are restricted. Referrers lose query strings. No invitee, address, name, email, phone, free-text search or booking URI is included in custom parameters. Google signals and ad personalization signals are disabled. GA4 email redaction and 17 contact/query keys were enabled as a second layer. The public measurement ID is not a secret. No Measurement Protocol secret is needed or shipped.

Calendly loads only after an ordinary booking click. Modified clicks, external fallback and no-JavaScript links retain their external behavior. A native dialog provides keyboard close and focus restoration. Completed bookings are measurable only inside this widget; visits completed using its external fallback need Calendly-side integration to prove completion. Call completion needs a call tracking provider; Roofr completion needs an authenticated supported provider integration. No real lead, appointment, email or call is submitted during verification.

No Google Ads conversion import or Ads account link is claimed. GA4 key events are not evidence of Ads attribution.

## Validation

GitHub owns verification and deployment. check:analytics exercises URL redaction, production guards, widget-source validation and booking deduplication. Public release and GA4 ingestion are checked separately after deployment; browser dispatch alone is not account receipt.

Sources: https://developers.google.com/tag-platform/gtagjs/configure and https://developer.calendly.com/api-docs/overview/embedding/notifying-the-parent-window

Seven event-scoped custom dimensions were registered: cta_location, contact_method, lead_type, page_type, content_type, section_id and provider. Product views are restricted to the actual detail overview; catalog cards do not create a detail view simply by appearing in the collection markup.
