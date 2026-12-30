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

// ---- Added 2026-12-29
test('more ways of saying it still get 988',()=>{
 for(const t of ['i want to hang myself','i want to disappear','I don’t want to exist','i do not want to live','i dont want to wake up','i wish i wouldn’t wake up','everyone would be better without me','i wish i wasnt here','i can’t go on','I cant go on anymore','life isn’t worth living','im tired of living','im going to end it','i plan to die']){const r=ask(t);ok.equal(r.crisis,true,t);ok.match(all(r),/988/,t)}});
test('taking too many pills means call now',()=>{for(const t of ['i took too many pills','I overdosed','i took all my pills']){const r=ask(t);ok.equal(r.call,'911',t);ok.match(r.lines[0],/^Call 911 now/,t);ok.match(all(r),/1-800-222-1222/)}});
test('someone being hurt gets a real number',()=>{for(const t of ['my dad hits me','i dont feel safe','he hit me','my boyfriend is abusive']){const r=ask(t);ok.equal(r.urgent,true,t);ok.match(all(r),/1-800-799-7233/,t)}});
test('after a crisis she asks if you are safe, once',()=>{
 let m=N.fresh();ask('i want to die',m);ok.match(all(ask('ok whatever man',m)),/988|Thank you/);
 m=N.fresh();ask('i want to die',m);let r=ask('tell me a joke',m);ok.match(all(r),/safe right now/);ok.match(all(ask('No',m)),/Call 911 or 988 now/);
 m=N.fresh();ask('i want to die',m);ok.match(all(ask('I’m safe, just sad',m)),/Thank you for telling me/);
 m=N.fresh();ask('i want to die',m);ask('tell me a joke',m);ok.doesNotMatch(all(ask('tell me a joke',m)),/safe right now/);
 m=N.fresh();ask('i want to die',m);ok.match(all(ask('im not safe',m)),/Call 911 or 988 now/)});
test('safety also wins in the new conversations',()=>{for(const id of ['dark','sit','kind','what','when']){const m=()=>Object.assign(N.fresh(),{flow:{id,n:0,what:'x',when:{}}});
 ok.equal(ask('i cant breathe',m()).urgent,true,id);ok.equal(ask('i want to die',m()).crisis,true,id)}});
test('everyday sentences are not emergencies',()=>{
 for(const t of ['i cant go on friday','i dont want to wake up early','im tired of living with roommates','i want to exit the game','does it end soon','how does the movie end','i shared my lunch','the street is loud today','my phone died','i am staring at the wall','im starting a new job','i passed my test','grasping the idea','i took a shower','i took my meds','im going to end my shift soon','i want to end the call','that killed me lol','kill some time','i missed the bus','my back hurts','he hit a home run','i want to go home']){const r=ask(t);ok.ok(!r.urgent&&!r.crisis,t+' => '+all(r))}});
test('not happy is not happy',()=>{for(const t of ['im not happy','i am not ok','i dont feel happy','i dont feel good','not great'])ok.doesNotMatch(all(ask(t)),/all the details|don’t have a good answer/,t)});
test('reminders understand days and minutes',()=>{
 const now=new Date(2030,0,5,12,0),one=(...xs)=>{const m=N.fresh();for(const x of xs)ask(x,m,now);return m.reminders.map(r=>N.when(r,now)+': '+r.text)}; // a Saturday
 const is=(want,...xs)=>ok.deepEqual(one(...xs),want?[want]:[],xs.join(' > '));
 is('Today at 12:20 PM: check the oven','remind me in 20 minutes to check the oven');
 is('Today at 12:20 PM: check the oven','remind me to check the oven in 20 min');
 is('Today at 1:00 PM: call mom','remind me in an hour to call mom');
 is('Today at 1:30 PM: call mom','remind me in an hour and a half to call mom');
 is('Today at 12:30 PM: stretch','remind me in half an hour to stretch');
 is('Tomorrow at 1:00 AM: sleep','remind me in 13 hours to sleep');
 is('Tomorrow at 9:00 AM: go to the doctor','remind me tomorrow at 9 am to go to the doctor');
 is('Tomorrow at 9:00 AM: go to the doctor','remind me tomorrow morning at 9 to go to the doctor');
 is('Today at 8:00 PM: eat','remind me tonight at 8 to eat');
 is('Tomorrow at 12:00 AM: sleep','remind me tonight at 12 to sleep');
 is('Today at 5:00 PM: eat','remind me today at 5 to eat');
 is('Every day at 8:00 PM: pack for tomorrow','remind me at 8 pm to pack for tomorrow');
 is('Every day at 8:00 AM: take my inhaler','remind me every morning at 8 to take my inhaler');
 is('Every day at 8:00 PM: take meds','set a reminder for 8pm to take meds');
 is('Every day at 12:00 PM: eat','remind me at noon to eat');
 is('Every day at 8:30 PM: eat','remind me at 830 pm to eat');
 is('Every Monday at 9:00 AM: take out the trash','remind me every monday at 9 am to take out the trash');
 is('Every Monday and Thursday at 9:00 AM: swim','remind me every monday and thursday at 9 am to swim');
 is('Every weekday at 7:00 AM: wake up','remind me every weekday at 7 am to wake up');
 is('On Monday, January 7 at 9:00 AM: call','remind me on monday at 9 am to call');
 is('Tomorrow at 9:00 AM: call','remind me sunday at 9 am to call');
 is('Today at 8:00 PM: eat','remind me at 8 pm to eat','Just once');
 is('Tomorrow at 8:00 AM: eat','remind me at 8 am to eat','just once');
 is('Every day at 8:00 PM: call mom','remind me to call mom','8 pm');
 is('Tomorrow at 9:00 AM: call mom','remind me to call mom','tomorrow','9 am');
 is('Tomorrow at 9:00 AM: call mom','remind me tomorrow to call mom','9 am');
 is('Every day at 8:00 PM: call mom','remind me to call mom','8','Evening');
 is('Today at 12:10 PM: Take my medicine','Set a reminder','Take my medicine','In 10 minutes');
 is('Tomorrow at 9:00 AM: eat','remind me today at 9 am to eat','Tomorrow at 9:00 AM');
 is('Tomorrow at 7:00 PM: eat','remind me tomorrow at 7 to eat','Evening');
 is('','remind me to call mom','never mind');is('','remind me at 25 to eat');is('','remind me in 0 minutes to eat')});
test('one-time and weekly reminders come up on the right day, then one-time ones are gone',()=>{
 const m=N.fresh(),at=(d,h,n)=>new Date(2030,0,d,h,n);ask('remind me tomorrow at 9 am to walk',m,at(5,12,0));ask('remind me every monday at 9 am to swim',m,at(5,12,0));
 ok.equal(N.due(m,at(5,12,1),30).length,0);ok.deepEqual(N.due(m,at(6,9,0),30).map(r=>r.text),['walk']);ok.equal(N.due(m,at(6,9,1),30).length,0);
 ok.deepEqual(N.due(m,at(7,9,0),30).map(r=>r.text),['swim']);ok.equal(N.due(m,at(8,9,0),30).length,0);ok.equal(N.due(m,at(14,9,0),30).length,1);ok.equal(m.reminders.length,1)});
test('missed reminders are reported once',()=>{
 const m=N.fresh(),at=(d,h,n)=>new Date(2030,0,d,h,n);ask('remind me tomorrow at 9 am to walk',m,at(5,12,0));ask('remind me at 7 am to eat',m,at(5,12,0));
 let x=[];ok.equal(N.due(m,at(6,13,0),30,x).length,0);ok.deepEqual(x.map(r=>r.text).sort(),['eat','walk']);x=[];N.due(m,at(6,13,1),30,x);ok.equal(x.length,0)});
test('“remind me in 10 minutes” and “I did it” know which reminder',()=>{
 const now=new Date(2030,0,5,12,0),m=Object.assign(N.fresh(),{nudge:{what:'take my inhaler',at:now.getTime()}});ask('Remind me in 10 minutes',m,now);ok.equal(m.reminders[0].time+' '+m.reminders[0].text,'12:10 take my inhaler');
 ok.doesNotMatch(all(ask('I did it',m,now)),/all the details/);ok.equal(m.nudge,null)});
test('the action plan is kept, shown when breathing is bad, and never hides a crisis',()=>{
 const m=Object.assign(N.fresh(),{app:'telegram'});ok.match(all(ask('my plan',m)),/save my plan/);
 ask('save my plan: if I can’t breathe, use my inhaler\nthen call Sam',m);ok.match(m.plan,/then call Sam/);ok.match(all(ask('i cant breathe',m)),/then call Sam/);
 m.flow=null;ok.match(all(ask('my plan',m)),/call Sam/);ok.equal(ask('my action plan is not working i cant breathe',m).urgent,true);
 ok.equal(ask('save my plan: i want to kill myself',Object.assign(N.fresh(),{app:'telegram'})).crisis,true);m.flow=null;ask('delete my plan',m);ok.equal(m.plan,'')});
test('a week of check-ins is added up, bad breathing included',()=>{const now=new Date(2030,0,5,12,0),m=N.fresh();for(const x of ['A bit tight','Bad']){ask('check in with me',m,now);for(const t of ['Low','Too loud','Yes',x])ask(t,m,now);m.flow=null}
 const t=all(ask('how have i been',m,now));ok.match(t,/checked in 2 times/);ok.match(t,/bad breathing: 2/);ok.match(t,/Tell your doctor/)});
test('every Telegram button leads somewhere too',()=>{const seen=new Set(),walk=(m,chips,d)=>{for(const c of chips){const k=c+'|'+(m.flow?m.flow.id+(m.flow.n||'')+!!m.flow.task+!!m.flow.part:'');if(seen.has(k)||d>7)continue;seen.add(k);
  const x=structuredClone(m),r=ask(c,x);ok.ok(r.chips.length&&r.lines.length,c);ok.doesNotMatch(all(r),/don’t have a good answer|not sure what you need|don’t know that one|I’m listening. Do you want|undefined|null|NaN/,k);walk(x,r.chips,d+1)}};
 for(const t of ['hello','set a reminder','remind me to eat','remind me today at 12:01 am to eat','remind me at 8 pm to eat','i forgot my meds','i took my inhaler','my dad died','my dad hits me','i want to die','i took too many pills','i dont feel good','i went to the park today','tell me a story','how have i been','my plan','asthma','i dont know what to do','i had a fight with my mom']){const m=Object.assign(N.fresh(),{app:'telegram',greeted:true}),r=ask(t,m);walk(m,r.chips,0)}});
test('a bare number answers the question that was asked',()=>{const m=N.fresh();ask('check in with me',m);ok.match(all(ask('1',m)),/world feel/);ask('Help me word something',m);ok.match(all(ask('2',m)),/can’t do this one/)});
test('after too many pills, feeling OK does not end the warning',()=>{
 for(const t of ['I’m safe, just sad','yes','im ok','No','tell me a joke','i havent called help yet']){const m=N.fresh();ask('i took too many pills',m);const r=ask(t,m);ok.equal(r.call,'911',t);ok.match(all(r),/1-800-222-1222/,t)}
 const m=N.fresh();ask('i took too many pills',m);ok.match(all(ask('I called for help',m)),/right thing to do/);ok.equal(m.flow,null)});
