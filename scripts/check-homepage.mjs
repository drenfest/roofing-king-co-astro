import { readBuildPolicy, robotsForPath } from './indexing-policy.mjs';
const indexingBuild = await readBuildPolicy();
import {assertContactActions} from './contact-checks.mjs';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as cheerio from 'cheerio';
const html = await fs.readFile('dist/index.html', 'utf8');
const $ = cheerio.load(html,{scriptingEnabled:false});
assert.equal($('[data-homepage-build="astro-components"]').length, 1, 'Homepage must use the native component route.');
assert.equal($('h1').length, 1);
assert.equal($('.rk-home-service-card').length, 8);
const {isExternalReviewSource}=await import('../src/data/review-source-policy.ts');
const reviewLibrary=JSON.parse(await fs.readFile('src/data/featured-reviews.json','utf8')).items;const homeReviewIds=JSON.parse(await fs.readFile('src/data/home.json','utf8')).reviews.reviewIds;const featuredReviews=homeReviewIds.map(id=>reviewLibrary.find(review=>review.id===id));
assert.equal($('.rk-home-review-card').length, featuredReviews.length);
for(const review of featuredReviews){
  const card=$('.rk-home-review-card').filter((i,e)=>$(e).find('.rk-review-author').text().startsWith(review.author));
  assert.equal(card.length,1,'Featured review author must match the verified record.');
  const link=card.find('.rk-review-source');
  assert.equal(link.attr('href'),review.source.url);
  assert.ok(isExternalReviewSource(review.source),'Only external platform reviews are allowed.');
  assert.equal(link.attr('target'),'_blank');
  assert.ok(new URL(link.attr('href'),'https://www.roofkingco.com').protocol==='https:','Review sources need a working published HTTPS destination.');
  assert.equal(card.find('.rk-stars[aria-label]').length,review.rating?1:0,'Do not invent individual star scores.');
  assert.ok(card.find('p').text().includes(review.description),'Keep the verified excerpt intact.');
}
const galleryLibrary=JSON.parse(await fs.readFile('src/data/project-gallery.json','utf8'));
assert.equal($('.rk-project-gallery-item').length,Math.min(4,galleryLibrary.items.length),'Only the active gallery group should inflate homepage markup.');
assert.equal($('.rk-gallery-page').length,1,'Do not render hidden photo groups on the homepage.');
const galleryFallback=$('noscript .rk-gallery-fallback a');
assert.equal(galleryFallback.length,galleryLibrary.items.length,'Every retained photograph remains accessible in the no-JS fallback.');
assert.equal(new Set(galleryFallback.toArray().map(item=>$(item).attr('href'))).size,galleryLibrary.items.length,'Each retained photograph has a unique fallback link.');
assert.equal($('[data-component=FAQSection] details').length, JSON.parse(await fs.readFile('src/data/home.json','utf8')).faq.items.length);
assert.equal($('dialog').not('#rk-booking-dialog').length, 2, 'Retain quote and gallery dialogs.');
assert.equal($('dialog#rk-booking-dialog').length, 1, 'One accessible booking dialog per page.');
assertContactActions($);
assert.equal($('.rk-before-after-range[aria-label]').length, 1);
assert.ok($('.rk-home-hero img').attr('srcset'), 'Hero needs responsive image variants.');
assert.equal($('.rk-home-hero img').attr('fetchpriority'), 'high');
assert.equal($('main').text().includes('<div class='), false, 'Escaped import markup must never be visible.');
for (const img of $('main img').toArray()) {
  assert.ok($(img).attr('width') && $(img).attr('height'), 'Reserve space for ' + $(img).attr('src'));
}

const ids = $('[id]').toArray().map(e => $(e).attr('id'));
assert.equal(ids.length, new Set(ids).size, 'IDs must be unique across inline contact actions and modal content.');
assert.equal($('meta[name="robots"]').attr('content'), robotsForPath('/', indexingBuild.environment));
console.log('Homepage SSR, gallery, image sizing, booking and phone contact checks passed.');
const roofr = JSON.parse(await fs.readFile('src/data/roofr.json', 'utf8'));
assert.equal(new URL(roofr.estimatorUrl).origin, 'https://app.roofr.com');
for (const route of roofr.calculatorPaths) {
  const calculator = cheerio.load(await fs.readFile('dist' + route + 'index.html', 'utf8'));
  assert.equal(calculator('#roofr-estimator').length, 1, 'Missing estimator on ' + route);
  assert.ok(calculator('#roofr-estimator a').toArray().some(e => calculator(e).attr('href') === roofr.estimatorUrl), 'Missing no-JS estimator link.');
  assert.equal(calculator('#roofr-estimator iframe').length, 1, 'Render Roofr immediately, including on review hosts.');
  assert.equal(calculator('#roofr-estimator iframe').attr('src'),roofr.estimatorUrl);
  assert.ok(calculator('#roofr-estimator iframe').attr('title'));
}
console.log('Both calculator URLs load the Roofr estimator immediately and a direct-link fallback.');
