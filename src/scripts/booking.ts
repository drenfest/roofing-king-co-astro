import { placement, track } from './analytics';
type CalendlyApi = { initInlineWidget: (options: {url: string; parentElement: HTMLElement}) => void };
type BookingWindow = Window & { Calendly?: CalendlyApi };
let widgetScript: Promise<void> | undefined;
function loadWidget() {
  return widgetScript ||= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script'); script.src = 'https://assets.calendly.com/assets/external/widget.js'; script.async = true;
    script.onload = () => resolve(); script.onerror = () => { widgetScript = undefined; script.remove(); reject(new Error('Calendar unavailable')); };
    document.head.append(script);
  });
}
export function initBooking() {
  const dialog = document.querySelector<HTMLDialogElement>('#rk-booking-dialog');
  const host = document.getElementById('rk-booking-widget');
  if (!dialog || !host || dialog.dataset.ready) return;
  dialog.dataset.ready = 'true';
  const bookingUrl = dialog.dataset.bookingUrl!;
  let trigger: HTMLElement | null = null;
  let initialized = false;
  let bookingPlacement = 'content';
  const completed = new Set<string>();
  dialog.querySelector('[data-booking-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    track('booking_close', { cta_location: bookingPlacement });
    if (trigger?.getClientRects().length) trigger.focus();
  });
  document.addEventListener('click', async event => {
    const target = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
    if (!target || target.hasAttribute('data-booking-fallback') || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    if (target.href.split('?')[0] !== bookingUrl) return;
    if (typeof dialog.showModal !== 'function') return;
    event.preventDefault(); trigger = target; bookingPlacement = placement(target);
    dialog.showModal();
    track('booking_open', { cta_location: bookingPlacement, provider: 'calendly' });
    if (initialized) return;
    try {
      await loadWidget();
      const api = (window as BookingWindow).Calendly;
      if (!api) return;
      api.initInlineWidget({ url: bookingUrl, parentElement: host }); initialized = true;
    } catch { track('booking_load_error', { provider: 'calendly' }); }
  });
  window.addEventListener('message', event => {
    if (event.origin !== 'https://calendly.com' || !initialized || !dialog.open) return;
    const frame = host.querySelector('iframe');
    if (!frame || event.source !== frame.contentWindow || !event.data || typeof event.data !== 'object') return;
    const common = { cta_location: bookingPlacement, provider: 'calendly', lead_source: 'website_booking' };
    if (event.data.event === 'calendly.event_type_viewed') track('booking_view', common);
    if (event.data.event === 'calendly.date_and_time_selected') track('booking_time_selected', common);
    if (event.data.event === 'calendly.event_scheduled') {
      // The booking URI is used only for local deduplication, never sent to GA4.
      const uri = event.data.payload?.event?.uri;
      if (typeof uri !== 'string' || !/^https:\/\/api\.calendly\.com\/scheduled_events\/[a-zA-Z0-9-]+$/.test(uri) || completed.has(uri)) return;
      completed.add(uri);
      try { if (sessionStorage.getItem('rk-booked:' + uri)) return; sessionStorage.setItem('rk-booked:' + uri, '1'); } catch { /* In-memory deduplication remains available. */ }
      track('generate_lead', { ...common, lead_type: 'scheduled_inspection' });
    }
  });
}
