type Params = Record<string, string | number | boolean>;
type AnalyticsWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; rkAnalyticsReady?: boolean };
const state = () => window as AnalyticsWindow;
const hosts = new Set(['roofkingco.com', 'www.roofkingco.com']);
const campaignKeys = new Set(['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id','gclid','dclid','gbraid','wbraid']);
export function safeUrl(raw: string, campaign = false): string {
  if (!raw) return '';
  try {
    const url = new URL(raw, location.href);
    if (!['https:', 'http:'].includes(url.protocol)) return '';
    const path = /@|%40/i.test(url.pathname) ? '/' : url.pathname;
    const clean = new URL(url.origin + path);
    if (campaign) url.searchParams.forEach((value, key) => {
      if (campaignKeys.has(key) && /^[a-zA-Z0-9._~+ -]{1,150}$/.test(value) && !/\b\d{10,}\b/.test(value)) clean.searchParams.set(key, value);
    });
    return clean.href;
  } catch { return ''; }
}
export function track(name: string, params: Params = {}) {
  if (!state().rkAnalyticsReady) return;
  state().gtag?.('event', name, { ...params, page_location: safeUrl(location.href, true), page_referrer: safeUrl(document.referrer), transport_type: 'beacon' });
}
export function placement(element: Element): string {
  if (element.closest('#rk-booking-dialog')) return 'booking_dialog';
  if (element.closest('.rk-native-quote-dialog')) return 'quote_dialog';
  if (element.closest('header,.rk-site-header')) return 'header';
  if (element.closest('footer,.rk-site-footer')) return 'footer';
  if (element.closest('[class*="hero"]')) return 'hero';
  if (element.closest('#quote-form,.rk-landing-estimate,.rk-home-final-cta')) return 'quote_section';
  return 'content';
}
const once = new Set<string>();
function sendOnce(key: string, event: string, params: Params = {}) {
  if (once.has(key)) return;
  once.add(key); track(event, params);
}
export function initAnalytics() {
  if (state().rkAnalyticsReady || !hosts.has(location.hostname) || /^\/hud(?:\/|$)/i.test(location.pathname)) return;
  const config = JSON.parse(document.getElementById('rk-analytics-config')?.textContent || '{}');
  if (!config.enabled || !/^G-[A-Z0-9]+$/.test(config.measurementId)) return;
  state().dataLayer = state().dataLayer || [];
  // gtag requires Arguments objects, not arrays, in its command queue.
  state().gtag = function () { state().dataLayer!.push(arguments); };
  state().gtag!('js', new Date());
  state().gtag!('config', config.measurementId, {
    page_location: safeUrl(location.href, true), page_referrer: safeUrl(document.referrer),
    allow_google_signals: false, allow_ad_personalization_signals: false,
    cookie_flags: 'SameSite=Lax;Secure', send_page_view: true,
  });
  state().rkAnalyticsReady = true;
  const tag = document.createElement('script'); tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + config.measurementId;
  document.head.append(tag);
  const path = location.pathname;
  const pageType = path === '/' ? 'home' : path.startsWith('/blog/') ? 'article_or_blog' : path.startsWith('/products/') ? 'product_or_collection' : /calculator/.test(path) ? 'calculator' : /contact-us/.test(path) ? 'contact' : /offers/.test(path) ? 'offer' : 'service_or_company';
  track('content_view', { page_type: pageType });
  const product = document.querySelector<HTMLElement>('[data-product-options]')?.dataset.productOptions;
  if (product && path.startsWith('/products/')) track('product_view', { item_id: product });
  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const anchor = target.closest<HTMLAnchorElement>('a[href]');
    const context = { cta_location: placement(target) };
    if (anchor) {
      const raw = anchor.getAttribute('href') || '';
      if (raw.startsWith('tel:')) { track('phone_click', { ...context, contact_method: 'phone' }); return; }
      if (raw.startsWith('mailto:')) { track('email_click', { ...context, contact_method: 'email' }); return; }
      let url: URL; try { url = new URL(anchor.href); } catch { return; }
      if (url.hostname === 'calendly.com') { track('booking_click', { ...context, contact_method: 'calendly', booking_mode: anchor.hasAttribute('data-booking-fallback') ? 'external' : 'embedded' }); return; }
      if (anchor.hasAttribute('data-quote-open') || url.hash === '#quote-form') { track('quote_open', context); return; }
      if (anchor.matches('.rk-gallery-lightbox-link')) { track('gallery_open', { ...context, photo_type: anchor.dataset.photoKind || 'unspecified' }); return; }
      const destination = safeUrl(url.href);
      if (/\.(pdf|docx?|xlsx?|csv|zip)$/i.test(url.pathname)) { track('file_download', { ...context, link_url: destination, file_extension: url.pathname.split('.').pop() || '' }); return; }
      if (/google\.[^/]+$|maps\.app\.goo\.gl$/.test(url.hostname) && /maps|directions/.test(url.href)) { track('directions_click', { ...context, link_domain: url.hostname }); return; }
      if (/bbb\.org$|angi\.com$|birdeye\.com$/.test(url.hostname) || (/google\./.test(url.hostname) && /review|search/.test(url.href))) { track('review_click', { ...context, link_domain: url.hostname }); return; }
      if (/(^|\.)(facebook\.com|instagram\.com|linkedin\.com|youtube\.com|yelp\.com|tiktok\.com|x\.com)$/.test(url.hostname)) { track('social_click', { ...context, link_domain: url.hostname }); return; }
      if (/roofr\.com$/.test(url.hostname)) { track('estimator_open', { ...context, provider: 'roofr' }); return; }
      if (hosts.has(url.hostname) && url.pathname !== path) track('navigation_click', { ...context, destination_path: url.pathname });
      else if (!hosts.has(url.hostname)) track('outbound_click', { ...context, link_domain: url.hostname, link_url: url.origin });
    }
    const tab = target.closest('[role="tab"]');
    if (tab) track('select_content', { content_type: 'tab', content_id: tab.getAttribute('aria-controls') || 'tab' });

  }, true);
  // Only option IDs and component types are collected; search/form text is never read.
  document.addEventListener('change', event => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.type === 'range' && target.closest('[class*="comparison"],.rk-before-after,.rk-service-comparison')) {
      sendOnce('comparison', 'comparison_interact', { content_type: 'before_after' }); return;
    }
    if (!(target instanceof HTMLSelectElement)) return;
    if (!target.closest('.rk-gallery-search-tools,[data-catalog-filters],[data-blog-filters],.rk-spec-filter-controls')) return;
    const allowed = Array.from(target.options).some(option => option.value === target.value);
    if (allowed) track('filter_select', { content_type: target.closest('.rk-gallery-search-tools') ? 'gallery' : target.closest('[data-blog-filters]') ? 'blog' : 'products', filter_value: target.value.slice(0,80) });
  }, true);
  document.addEventListener('input', event => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.type === 'search' && target.closest('.rk-gallery-search-tools,[data-blog-filters]')) {
      sendOnce('search_used', 'search_used', { content_type: target.closest('.rk-gallery-search-tools') ? 'gallery' : 'blog' });
    }
  }, true);
  document.addEventListener('toggle', event => {
    const target = event.target;
    if (target instanceof HTMLDetailsElement && target.open && target.closest('[data-component="FAQSection"]')) {
      track('faq_open', { content_id: 'faq_' + Array.from(target.parentElement?.children || []).indexOf(target) });
    }
  }, true);
  const marks = [25, 50, 75, 90];
  let scheduled = false;
  const scroll = () => {
    if (scheduled) return; scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false; const height = document.documentElement.scrollHeight - innerHeight;
      if (height <= 0) return;
      const percent = Math.min(100, Math.round(scrollY / height * 100));
      for (const mark of marks) if (percent >= mark) sendOnce('scroll_' + mark, 'scroll_depth', { percent_scrolled: mark });
    });
  };
  document.addEventListener('scroll', scroll, { passive: true });
  let engaged = 0; let last = Date.now();
  document.addEventListener('visibilitychange', () => { last = Date.now(); });
  window.setInterval(() => {
    const now = Date.now(); if (!document.hidden) engaged += Math.min(now - last, 1500); last = now;
    for (const seconds of [30,60,120]) if (engaged >= seconds * 1000) sendOnce('engaged_' + seconds, 'engaged_read', { engagement_seconds: seconds });
  }, 1000);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        const element = entry.target as HTMLElement;
        const section = element.matches('.roofr-estimator') ? 'roofr_estimator' : element.id || element.dataset.component || 'section';
        sendOnce('section_' + section, section === 'roofr_estimator' ? 'estimator_view' : 'section_view', { section_id: section }); observer.unobserve(element);
      }
    }, { threshold: 0.15 });
    document.querySelectorAll('#quote-form,.roofr-estimator,[data-component="FAQSection"],[data-gallery-topic],#product-overview').forEach(element => observer.observe(element));
  }
}
