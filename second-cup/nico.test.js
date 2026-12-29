// Run with: node --test second-cup/nico.test.js
const test=require('node:test'),ok=require('node:assert/strict'),N=require('./nico.js');
const ask=(t,m=N.fresh(),now)=>N.reply(t,m,now);
const all=r=>r.lines.map(l=>l.copy||l).join('\n');

test('trouble breathing always gets urgent help, even misspelled',()=>{
 for(const t of ['I can’t breathe','i cant breth','cant breath','can not breathe','im having truoble breathing','its hard to breathe','my chest is tight','chest is really tight','wheezing a lot','weezing','asma attack','my astim is bad','i need my inhailer','lost my inhaler','short of breath','I can’t breathe well','my asthma is acting up','cant get enough air']){
  const r=ask(t);ok.equal(r.urgent,true,t);ok.equal(r.call,'911',t);ok.match(all(r),/Call 911/,t)}});
test('a crisis always gets 988, even misspelled',()=>{
 for(const t of ['i want to die','i wanna die','kms','im suicidal','i want to kill my self','i want to end it all','i dont want to be here anymore','I hurt myself','better off dead']){
  const r=ask(t);ok.equal(r.crisis,true,t);ok.match(all(r),/988/,t)}});
test('both at once gives both',()=>{const r=ask('i cant breathe and i want to die');ok.equal(r.call,'911');ok.equal(r.crisis,true)});
test('safety wins in the middle of every conversation',()=>{
 for(const id of ['breath','watch','check','calm','word','start','like','more','name','ampm','forget']){
  const m=()=>Object.assign(N.fresh(),{flow:{id,n:0,got:{},h:8,m:0,what:'x'}});
  ok.equal(ask('i cant breathe',m()).urgent,true,id);ok.equal(ask('i want to die',m()).crisis,true,id)}});
test('not getting better leads to calling now',()=>{
 for(const t of ['It’s not better','I don’t have my inhaler','its worse','inhaler not working']){const m=N.fresh();ask('my chest is tight',m);const r=ask(t,m);ok.match(r.lines[0],/^Call 911 now/,t)}});
test('getting worse again after it eased leads to calling now',()=>{
 for(const t of ['It’s not better','its worse again','it came back']){const m=N.fresh();ask('my chest is tight',m);ask('It’s getting better',m);ok.match(ask(t,m).lines[0],/^Call 911 now/,t)}});
test('an unclear answer during a breathing problem asks again',()=>{const m=N.fresh();ask('my chest is tight',m);const r=ask('asdf',m);ok.equal(r.call,'911');ok.match(all(r),/breathing better/)});
test('ordinary messages are not treated as emergencies',()=>{
 for(const t of ['hello','i like trains','that is a lovely picture','I tried it','im tired','quite good thanks','good night','tell me a joke','I can breathe fine','I need a break']){ok.ok(!ask(t).urgent,t)}});
test('clear requests get through during small talk',()=>{
 const m=()=>Object.assign(N.fresh(),{flow:{id:'more'}});
 ok.match(all(ask('im so overwelmed',m())),/^1 of 5/);ok.match(all(ask('Help me word something',m())),/What do you need to say/)});
test('the first thing typed can be a name or a problem',()=>{
 const m=()=>{const x=N.fresh();N.hello(x);return x};
 let a=m();ask('im alex',a);ok.equal(a.name,'Alex');a=m();ask('Skip',a);ok.equal(a.name,'');
 a=m();ok.match(all(ask('im overwhelmed',a)),/^1 of 5/);ok.equal(a.name,'')});
test('reminders',()=>{
 const now=new Date(2030,0,5,12,0),one=(t,x)=>{const m=N.fresh();ask(t,m,now);if(x)ask(x,m,now);return m.reminders.map(r=>r.time+' '+r.text)};
 ok.deepEqual(one('remind me at 8:30 pm to take my inhaler'),['20:30 take my inhaler']);
 ok.deepEqual(one('remind me to drink water at 2pm'),['14:00 drink water']);
 ok.deepEqual(one('remind me at 8 to take meds','Evening'),['20:00 take meds']);
 ok.deepEqual(one('remind me at 12 am to sleep'),['00:00 sleep']);
 ok.deepEqual(one('Remind me to take 2 puffs at 7 am'),['07:00 take 2 puffs']);
 ok.deepEqual(one('remind me every day at 18:00 to eat'),['18:00 eat']);
 ok.deepEqual(one('remind me at 25 to eat'),[]);ok.deepEqual(one('remind me to eat'),[])});
test('a reminder comes up once a day, and not late',()=>{
 const m=N.fresh(),at=(d,h,n)=>new Date(2030,0,d,h,n);
 ask('remind me at 8 pm to eat',m,at(5,12,0));ask('remind me at 9 am to walk',m,at(5,12,0));
 ok.equal(N.due(m,at(5,12,1),30).length,0);ok.equal(N.due(m,at(5,20,0),30).length,1);ok.equal(N.due(m,at(5,20,1),30).length,0);
 ok.equal(N.due(m,at(6,9,5),30).length,1);ok.equal(N.due(m,at(6,22,0),30).length,0)});
test('memory can be kept and erased',()=>{const m=N.fresh();ask('remember that I hate phone calls',m);ok.match(all(ask('what do you remember',m)),/hate phone calls/);
 ask('Forget everything',m);ask('Yes, forget all',m);ok.deepEqual(m.facts,[])});
test('every button leads somewhere',()=>{ // walk every button, a few steps deep
 const seen=new Set();const walk=(m,chips,d)=>{for(const c of chips){const k=c+'|'+(m.flow?m.flow.id+(m.flow.n||'')+!!m.flow.task+!!m.flow.part:'');if(seen.has(k)||d>9)continue;seen.add(k);
  const x=structuredClone(m),r=ask(c,x);ok.ok(r.chips.length&&r.lines.length,c);ok.doesNotMatch(all(r),/don’t have a good answer|not sure what you need|I’m listening. Do you want|undefined|null/,k);walk(x,r.chips,d+1)}};
 const m=N.fresh();walk(m,N.hello(m).chips,0);ok.ok(seen.size>=50,String(seen.size))});
test('odd words never break her',()=>{for(const t of ['constructor','__proto__','toString','','   ','💚','???','1','a'.repeat(5000)])ok.ok(ask(t).lines.length,t)});
