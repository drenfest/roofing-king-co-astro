import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
function module(file, globals, imports={}) {
 const exports={};
 const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{exports,require:key=>imports[key],URL,Set,Promise,...globals});return exports;
}
const docListeners={}, winListeners={}, sent=[], appended=[];
class Element {closest(){return null;}}
const location=new URL('https://www.roofkingco.com/roofing/?email=private%40example.com&utm_source=google#private');
const document={referrer:'https://example.com/?email=private@example.com',hidden:false,documentElement:{scrollHeight:2000},
 getElementById:()=>({textContent:JSON.stringify({enabled:true,measurementId:'G-G1SVVJK911'})}),
 querySelector:()=>null,querySelectorAll:()=>[],addEventListener:(name,fn)=>docListeners[name]=fn,
 createElement:()=>({}),head:{append:tag=>appended.push(tag)}};
const window={setInterval(){},addEventListener:(name,fn)=>winListeners[name]=fn};
const globals={location,document,window,Element,HTMLSelectElement:class {},HTMLInputElement:class {},HTMLDetailsElement:class {},innerHeight:800,scrollY:0,requestAnimationFrame:fn=>fn()};
const analytics=module('src/scripts/analytics.ts',globals);
assert.equal(analytics.safeUrl(location.href,true),'https://www.roofkingco.com/roofing/?utm_source=google');
assert.equal(analytics.safeUrl('https://example.com/a?token=secret#x'),'https://example.com/a');
assert.equal(analytics.safeUrl('https://example.com/person%40example.com'),'https://example.com/');
assert.equal(analytics.safeUrl('mailto:private@example.com'),'');
assert.equal(analytics.safeUrl(''),'','Direct traffic has no referrer');
assert.equal(analytics.safeUrl('https://example.com/?utm_campaign=person%40example.com',true),'https://example.com/');
for (const href of ['http://localhost:4321/','https://review.example.com/','https://www.roofkingco.com/hud/']) {
 const other=module('src/scripts/analytics.ts',{...globals,location:new URL(href),window:{}});other.initAnalytics();
}
const disabled=module('src/scripts/analytics.ts',{...globals,window:{},document:{...document,getElementById:()=>({textContent:'{"enabled":false}'})}});disabled.initAnalytics();
assert.equal(appended.length,0,'Preview/HUD/nonproduction must not load Google');
analytics.initAnalytics();analytics.initAnalytics();
assert.equal(appended.length,1,'Only one Google tag loader per page');
const queue=window.dataLayer.map(args=>Array.from(args));
assert.equal(queue.filter(args=>args[0]==='config').length,1,'No duplicate initial pageviews');
assert.ok(!JSON.stringify(queue).includes('private'));
window.gtag=(...args)=>sent.push(args);
const widgetFrame={contentWindow:{}};
const host={querySelector:()=>widgetFrame};
const dialogListeners={};
const dialog={dataset:{bookingUrl:'https://calendly.com/roofkingco-info/30-minute-roof-deck-inspection'},open:false,
 querySelector:()=>({addEventListener(){}}),addEventListener:(name,fn)=>dialogListeners[name]=fn,
 showModal(){this.open=true;},close(){this.open=false;}};
const bookingDocument={querySelector:()=>dialog,getElementById:()=>host,
 addEventListener:(name,fn)=>docListeners[name]=fn,createElement:()=>({}),head:{append:script=>queueMicrotask(()=>script.onload())}};
let widgetCount=0;window.Calendly={initInlineWidget:()=>widgetCount++};
const stored=new Map();
const booking=module('src/scripts/booking.ts',{...globals,document:bookingDocument,sessionStorage:{getItem:key=>stored.get(key),setItem:(key,val)=>stored.set(key,val)}},{'./analytics':analytics});
booking.initBooking();
class Link extends Element {href=dialog.dataset.bookingUrl;hasAttribute(){return false;}closest(){return this;}}
const link=new Link();
await docListeners.click({target:link,button:0,preventDefault(){},ctrlKey:false,metaKey:false,shiftKey:false,altKey:false});
assert.equal(widgetCount,1);
const message={origin:'https://calendly.com',source:widgetFrame.contentWindow,data:{event:'calendly.event_scheduled',payload:{event:{uri:'https://api.calendly.com/scheduled_events/1234-abcd'},invitee:{email:'private@example.com'}}}};
winListeners.message({...message,origin:'https://evil.example'});
winListeners.message({...message,source:{}});
winListeners.message({...message,data:{event:'calendly.event_type_viewed'}});
assert.equal(sent.filter(args=>args[1]==='generate_lead').length,0,'Views and spoofed messages are not leads');
winListeners.message(message);winListeners.message(message);
assert.equal(sent.filter(args=>args[1]==='generate_lead').length,1,'One confirmed booking produces one lead');
assert.ok(!JSON.stringify(sent).includes('scheduled_events'));
assert.ok(!JSON.stringify(sent).includes('private@example.com'));
dialog.open=false;winListeners.message({...message,data:{...message.data,payload:{event:{uri:'https://api.calendly.com/scheduled_events/5678'}}}});
assert.equal(sent.filter(args=>args[1]==='generate_lead').length,1,'Closed widget cannot produce leads');
console.log('Analytics guards, URL redaction, trusted widget completion and deduplication passed.');
