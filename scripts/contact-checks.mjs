import assert from 'node:assert/strict';
import site from '../src/data/site.json' with {type:'json'};
const booking='https://calendly.com/roofkingco-info/30-minute-roof-deck-inspection';
export function assertContactActions($,expected=2){
 assert.equal($('form.rk-quote-form,[data-form-mode="preview"]').length,0,'A public quote CTA must not lead to a non-delivering preview form.');
 assert.equal($('[data-contact-actions]').length,expected,'Shared contact choices render inline and in the dialog.');
 assert.equal($('dialog[aria-labelledby="quote-dialog-title"] [data-contact-actions]').length,1,'The quote dialog must offer real contact choices.');
 if($('#quote-form').length)assert.equal($('#quote-form [data-contact-actions]').length,1,'The no-JavaScript quote anchor must offer real contact choices.');
 assert.equal($('#quote-form input,#quote-form select,#quote-form textarea,#quote-form button[type=submit]').length,0,'Do not collect customer details without a delivery endpoint.');
 for(const action of $('[data-contact-actions]').toArray()){
  assert.equal($(action).find(`a[href="${booking}"]`).text().replace('→','').trim(),'Book an inspection');
  assert.equal($(action).find(`a[href="${site.phoneHref}"]`).text().trim(),'Call '+site.phone);
  assert.equal($(action).find('input,select,textarea,button[type=submit]').length,0);
 }
 assert.equal($('#quote-dialog-title').text(),'Get a free quote');
 assert.ok(!$('main').text().includes('Online quote requests are coming soon.'));
}
