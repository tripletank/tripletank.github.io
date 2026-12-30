// Second Cup: the page around Nico. All data stays in this browser (localStorage).
(()=>{'use strict';
const KEY='second-cup',$=id=>document.getElementById(id);
const CARDS=[['I need quiet','I’m autistic and I’m overloaded right now.\n\nPlease give me quiet and some space.'],['I can’t talk','I can’t talk right now.\n\nPlease ask me yes or no questions, or let me type.'],['Say it plainly','Please tell me one thing at a time, in plain words.\n\nI may need extra time to answer.'],['Asthma help','I have asthma and I’m having trouble breathing.\n\nPlease help me get my inhaler. If I can’t talk or I’m not getting better, call 911.']];
const start=()=>({mem:Nico.fresh(),log:[],chips:[],one:false,plain:false,big:false,read:false,breaths:[],plan:{red:'',yellow:'',daily:'',person:'',phone:'',doctor:''},cards:CARDS.map(c=>[...c]),
 lists:[{name:'Morning',items:['Drink water','Take my daily medicine','Eat something','Wash face and brush teeth','Get dressed','Check bag: inhaler, phone, keys, headphones'].map(t=>({t,d:''}))},{name:'Evening',items:['Eat dinner','Take my evening medicine','Charge phone and headphones','Pick clothes for tomorrow','Put my inhaler by the bed','Lights low'].map(t=>({t,d:''}))}]});
// Only accept saved data that has the right shape, so a bad backup file can't break the page.
function shape(x){const s=start();if(!x||typeof x!=='object')return s;
 for(const k in s){const a=s[k],b=x[k];if(b===undefined||b===null||typeof a!==typeof b||Array.isArray(a)!==Array.isArray(b))continue;s[k]=k==='mem'||k==='plan'?Object.fromEntries(Object.entries(a).map(([n,v])=>[n,b[n]!==undefined&&b[n]!==null&&(v===null||typeof v===typeof b[n]&&Array.isArray(v)===Array.isArray(b[n]))?b[n]:v])):b}
 s.mem.greeted=!!(x.mem&&x.mem.greeted);
 s.lists=s.lists.filter(l=>l&&Array.isArray(l.items));s.breaths=s.breaths.filter(b=>b&&b.at);s.cards=s.cards.filter(c=>Array.isArray(c)&&c.length===2);s.mem.reminders=s.mem.reminders.filter(r=>r&&/^\d\d:\d\d$/.test(r.time));return s}
let S=start(),canSave=true;try{S=shape(JSON.parse(localStorage.getItem(KEY)))}catch(e){}
function save(){S.mem.plan=S.plan.red;try{localStorage.setItem(KEY,JSON.stringify(S));canSave=true}catch(e){canSave=false}}
// h('p',{class:'soft'},'text',child) builds an element. Text is always added as text, never as HTML.
function h(tag,props,...kids){const e=document.createElement(tag);for(const k in props||{}){const v=props[k];if(k.startsWith('on'))e[k]=v;else if(v===true)e.setAttribute(k,'');else if(v!==false&&v!=null)e.setAttribute(k,v)}e.append(...kids.flat().filter(x=>x!=null&&x!==false));return e}
const today=()=>Nico.day(new Date()),tel=n=>'tel:'+String(n).replace(/[^\d+*#]/g,'');
function look(){document.documentElement.className=(S.plain?'plain ':'')+(S.big?'big':'')}
async function copy(text,b){const was=b.textContent;try{await navigator.clipboard.writeText(text);b.textContent='Copied'}catch(e){const t=h('textarea',{},text);document.body.append(t);t.select();b.textContent=document.execCommand('copy')?'Copied':'Could not copy';t.remove()}setTimeout(()=>b.textContent=was,2000)}
function file(name,type,text){const a=h('a',{href:URL.createObjectURL(new Blob([text],{type})),download:name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
const input=(label,value,set,p)=>h('label',{class:'f'},h('span',{},label),h(p&&p.area?'textarea':'input',Object.assign({type:p&&p.area?null:'text',oninput:e=>{set(e.target.value);save()}},p&&p.area?{placeholder:p.placeholder}:p,p&&p.area?{}:{value}),p&&p.area?value:null));

/* ---------- Talk ---------- */
const OPEN={breath:['#breath','Open Breathing'],calm:['#calm','Open Calm'],day:['#day','Open My day']};
function line(m){
 if(m.y)return[h('p',{class:'y'},m.y)];
 const c=m.urgent?'n urgent':'n';
 const out=m.lines.map(l=>typeof l==='string'?h('p',{class:c},l):h('div',{class:'copy'},h('p',{},l.copy),h('button',{onclick:e=>copy(l.copy,e.target)},'Copy')));
 const links=[];if(m.call)links.push(h('a',{class:'btn call',href:tel(m.call)},'Call '+m.call));
 if(m.crisis)links.push(h('a',{class:'btn call',href:'sms:988'},'Text 988'),h('a',{class:'btn call',href:'tel:988'},'Call 988'));
 if(OPEN[m.open])links.push(h('a',{class:'btn',href:OPEN[m.open][0]},OPEN[m.open][1]));
 if(links.length)out[m.urgent?'unshift':'push'](h('p',{class:'row'},links));return out}
function chips(){$('chips').replaceChildren(...S.chips.map(c=>h('button',{type:'button',onclick:()=>send(c)},c)))}
// Start reading at your last message, so the top of the answer (and any Call button) is in view.
function toLatest(){const you=$('log').querySelectorAll('.y');$('log').scrollTop=you.length?you[you.length-1].offsetTop-$('log').offsetTop:0}
function show(r){S.log.push({lines:r.lines,urgent:r.urgent,call:r.call,crisis:r.crisis,open:r.open});S.log=S.log.slice(-80);S.chips=r.chips;save();
 $('log').append(...line(S.log[S.log.length-1]));chips();toLatest();
 if(S.read&&window.speechSynthesis){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(r.lines.map(l=>l.copy||l).join('\n')))}}
function send(t){t=t.trim();if(!t)return;S.log.push({y:t});$('log').append(...line({y:t}));show(Nico.reply(t,S.mem))}
$('say').onsubmit=e=>{e.preventDefault();const t=$('msg').value;$('msg').value='';send(t)};
function talk(){$('log').replaceChildren(...S.log.flatMap(line));chips();if(!S.mem.greeted){show(Nico.hello(S.mem));return}toLatest()}

/* ---------- My day ---------- */
let edit=false;const later={};
function ics(r){const now=new Date(),d=(r.date||today()).replace(/-/g,''),t=r.time.replace(':','')+'00',esc=r.text.replace(/[\\;,]/g,'\\$&').replace(/\n/g,' '),stamp=now.toISOString().replace(/[-:]|\.\d+/g,'');
 file('reminder.ics','text/calendar',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Second Cup//EN','BEGIN:VEVENT','UID:'+stamp+'-'+Math.random().toString(36).slice(2)+'@second-cup','DTSTAMP:'+stamp,'DTSTART:'+d+'T'+t,'DURATION:PT5M',...(r.date?[]:['RRULE:FREQ='+(r.dow?'WEEKLY;BYDAY='+r.dow.map(n=>['SU','MO','TU','WE','TH','FR','SA'][n]).join(','):'DAILY')]),'SUMMARY:'+esc,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+esc,'TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n'))}
function day(){const t=today(),again=()=>{save();day()};
 const list=(l,li)=>{
  const left=l.items.filter(i=>i.d!==t),head=h('h2',{},l.name);
  if(edit)return[head,...l.items.map((i,n)=>h('div',{class:'tick'},h('span',{},i.t),h('button',{class:'link','aria-label':'Remove '+i.t,onclick:()=>{l.items.splice(n,1);again()}},'Remove'))),
   h('form',{class:'row',style:'margin-top:.8rem;flex-wrap:nowrap',onsubmit:e=>{e.preventDefault();const v=e.target.firstChild.value.trim();if(v){l.items.push({t:v.slice(0,120),d:''});again();$('day').querySelectorAll('form')[li].firstChild.focus()}}},h('input',{type:'text','aria-label':'New step for '+l.name,placeholder:'New step'}),h('button',{},'Add'))];
  if(!left.length)return[head,h('p',{},l.items.length?'All done for today.':'No steps yet. Tap “Change my lists” to add some.')];
  if(S.one){const i=left[(later[li]||0)%left.length];return[head,h('p',{style:'font-size:1.5rem;line-height:1.3'},i.t),h('div',{class:'row'},h('button',{class:'main',onclick:()=>{i.d=t;later[li]=0;again()}},'Done'),left.length>1&&h('button',{onclick:()=>{later[li]=(later[li]||0)+1;day()}},'Not now, show another'),h('span',{class:'soft'},left.length+' left'))]}
  return[head,...l.items.map(i=>h('label',{class:'tick'+(i.d===t?' done':'')},h('input',{type:'checkbox',checked:i.d===t,onchange:e=>{i.d=e.target.checked?t:'';e.target.closest('.tick').classList.toggle('done',e.target.checked);save()}}),h('span',{},i.t)))]};
 $('day').replaceChildren(h('h1',{},'My day'),h('p',{class:'soft'},'Ticks clear themselves every morning. Missing a day does nothing bad.'),
  h('div',{class:'row'},h('label',{class:'opt'},h('input',{type:'checkbox',checked:S.one,onchange:e=>{S.one=e.target.checked;again()}}),'Show one step at a time'),h('button',{class:'link',onclick:()=>{edit=!edit;day()}},edit?'Finish changing':'Change my lists')),
  ...S.lists.flatMap(list),
  h('h2',{},'Reminders'),h('p',{class:'soft'},'This page can only remind you while it’s open. For one that always rings, add it to your phone calendar or set a phone alarm.'),
  ...S.mem.reminders.map((r,n)=>h('div',{class:'entry'},h('p',{},h('strong',{},r.date||r.dow?Nico.when(r):Nico.clock(r.time)),' '+r.text),h('div',{},h('button',{class:'link',onclick:()=>ics(r)},'Add to calendar'),' ',h('button',{class:'link','aria-label':'Remove '+r.text,onclick:()=>{S.mem.reminders.splice(n,1);again()}},'Remove')))),
  h('form',{style:'margin-top:1rem',onsubmit:e=>{e.preventDefault();const f=e.target.elements;if(!f.what.value.trim()||!f.time.value)return;Nico.addReminder(S.mem,f.time.value,f.what.value,new Date());again()}},
   h('label',{class:'f'},h('span',{},'What'),h('input',{type:'text',name:'what',placeholder:'Take my inhaler',maxlength:80,required:true})),h('label',{class:'f'},h('span',{},'When, every day'),h('input',{type:'time',name:'time',required:true})),h('button',{},'Add reminder')))}

/* ---------- Calm ---------- */
let pacer=null;
function stopPacer(){clearInterval(pacer);pacer=null}
function pace(){if(pacer){stopPacer();calm();return}
 let n=0;$('pace').textContent='Stop';
 const tick=()=>{const p=n%10,inn=p<4;if(p===0||p===4){$('tea').style.transitionDuration=(inn?4:6)+'s';$('tea').style.transform='scaleY('+(inn?.92:.08)+')'}$('count').textContent=inn?'Breathe in, '+(4-p):'Breathe out, '+(10-p);n++};
 tick();pacer=setInterval(tick,1000)}
function calm(){stopPacer();
 $('calm').replaceChildren(h('h1',{},'Too much right now?'),h('ol',{},Nico.tooMuch.map(t=>h('li',{},t))),
  h('div',{class:'row'},h('button',{onclick:()=>{S.plain=!S.plain;save();look();calm()}},S.plain?'Bring back colors and pictures':'Make this screen plain and quiet')),
  h('h2',{},'Show someone a card'),h('p',{class:'soft'},'It fills the screen in big letters, so you don’t have to talk.'),h('div',{class:'row'},S.cards.map((c,i)=>h('button',{onclick:()=>card(i)},c[0]))),
  h('h2',{},'Breathe with the cup'),h('p',{class:'soft'},'In for 4, out for 6. No holding. Skip this if your chest is tight or you’re wheezing, and use ',h('a',{href:'#breath'},'Breathing'),' instead.'),
  h('div',{id:'cup','aria-hidden':'true'},h('div',{id:'tea'})),h('p',{id:'count'}),h('button',{id:'pace',onclick:pace},'Start'),
  h('h2',{},'Afterwards'),h('p',{},'Water, something easy to eat, and rest. You can cancel the next thing. '),h('a',{class:'btn',href:'#talk',onclick:()=>send('Cancel plans')},'Help me cancel plans'))}
function card(i,change){const c=S.cards[i],d=$('card');
 $('cardin').replaceChildren(...(change?[h('label',{class:'f'},h('span',{},'Words on the card'),h('textarea',{id:'cw'},c[1])),h('div',{class:'row'},h('button',{onclick:()=>{c[1]=$('cw').value.trim()||CARDS[i][1];save();card(i)}},'Save'),h('button',{onclick:()=>card(i)},'Cancel'))]
  :[h('p',{id:'cardtext'},c[1]),h('div',{class:'row'},h('button',{autofocus:true,onclick:()=>d.close()},'Close'),h('button',{onclick:()=>card(i,true)},'Change the words'))]));
 if(!d.open)d.showModal()}

/* ---------- Breathing ---------- */
const BAD=['Mild','Medium','Bad'],PUFF={no:'No',yes:'Yes, for symptoms',before:'Yes, before exercise'},SET=['Smoke','Cold air','Exercise','Dust','Pets','Pollen','A cold or flu','Strong smell','Stress'];
let since=0,sinceTimer=null;
const when=ms=>new Date(ms).toLocaleString([], {weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
function sums(){const now=Date.now(),D=864e5,puffs=new Set(S.breaths.filter(b=>b.puff==='yes'&&now-b.at<7*D&&b.at<=now).map(b=>Nico.day(new Date(b.at)))).size,nights=new Set(S.breaths.filter(b=>b.night&&now-b.at<30*D&&b.at<=now).map(b=>Nico.day(new Date(b.at)))).size;return{puffs,nights}}
function report(){const s=sums();return['Breathing log'+(S.mem.name?' for '+S.mem.name:'')+', made '+today(),'','Quick-relief inhaler for symptoms: '+s.puffs+' of the last 7 days','Woken at night by asthma: '+s.nights+' of the last 30 nights','',...S.breaths.map(b=>when(b.at)+' | '+b.bad+' | Inhaler: '+(PUFF[b.puff]||'')+(b.night?' | Woke me up':'')+(b.set&&b.set.length?' | '+b.set.join(', '):'')+(b.note?' | '+b.note:''))].join('\n')}
function breath(){const again=()=>{save();breath()},sos=S.mem.sos,s=sums(),now=new Date(),local=new Date(now-now.getTimezoneOffset()*6e4).toISOString().slice(0,16);clearInterval(sinceTimer);
 const clockLine=()=>{const m=Math.floor((Date.now()-since)/6e4);return 'Started '+new Date(since).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+', '+m+(m===1?' minute':' minutes')+' ago.'+(m>=15?' It has been 15 minutes. If you aren’t better, call '+sos+' now.':'')};
 const timer=h('p',{role:'status'},since?clockLine():'');sinceTimer=setInterval(()=>{const t=since?clockLine():'';if(t!==timer.textContent)timer.textContent=t},5000);
 const warn=[];if(s.puffs>2)warn.push('You used your quick-relief inhaler for symptoms on '+s.puffs+' of the last 7 days.');if(s.nights>2)warn.push('Asthma woke you on '+s.nights+' of the last 30 nights.');
 $('breath').replaceChildren(
  h('div',{id:'now'},h('h2',{},'Call '+sos+' now if any of these is true'),h('ul',{},Nico.dangerSigns.map(t=>h('li',{},t))),h('a',{class:'btn call',href:tel(sos)},'Call '+sos)),
  h('h2',{},'If none of those are true'),h('ol',{},['Sit up straight. Don’t lie down.','Use your quick-relief inhaler the way your asthma action plan says.','Stay near another person if you can.','If you aren’t better after 15 minutes, or you get worse at any time, call '+sos+'.'].map(t=>h('li',{},t))),
  S.plan.red&&h('p',{style:'white-space:pre-line'},h('strong',{},'My plan: '),S.plan.red),
  h('div',{class:'row'},h('button',{onclick:e=>{since=since?0:Date.now();e.target.textContent=since?'Clear the time':'Mark the time now';timer.textContent=since?clockLine():''}},since?'Clear the time':'Mark the time now'),S.plan.phone&&h('a',{class:'btn',href:tel(S.plan.phone)},'Call '+(S.plan.person||S.plan.phone)),S.cards[3]&&h('button',{onclick:()=>card(3)},'Show someone the asthma card')),timer,
  h('h2',{},'Write it down'),
  h('form',{onsubmit:e=>{e.preventDefault();const f=new FormData(e.target),at=new Date(f.get('at')).getTime();S.breaths.unshift({at:at||Date.now(),bad:f.get('bad'),puff:f.get('puff'),night:!!f.get('night'),set:f.getAll('set'),note:String(f.get('note')).trim().slice(0,300)});S.breaths.sort((a,b)=>b.at-a.at);const bad=f.get('bad')==='Bad';again();if(bad)$('scroll').scrollTop=0;else $('logged').scrollIntoView()}},
   h('label',{class:'f'},h('span',{},'When'),h('input',{type:'datetime-local',name:'at',value:local,max:local,required:true})),
   h('fieldset',{},h('legend',{},'How bad was it?'),BAD.map((b,i)=>h('label',{class:'opt'},h('input',{type:'radio',name:'bad',value:b,checked:!i}),b))),
   h('fieldset',{},h('legend',{},'Did you use your quick-relief inhaler?'),Object.entries(PUFF).map(([k,v],i)=>h('label',{class:'opt'},h('input',{type:'radio',name:'puff',value:k,checked:!i}),v))),
   h('label',{class:'opt'},h('input',{type:'checkbox',name:'night'}),'It woke me up at night'),
   h('fieldset',{style:'margin-top:.8rem'},h('legend',{},'What was around? (Skip if you don’t know)'),SET.map(t=>h('label',{class:'opt'},h('input',{type:'checkbox',name:'set',value:t}),t))),
   h('label',{class:'f'},h('span',{},'Anything else'),h('input',{type:'text',name:'note',maxlength:300})),h('button',{class:'main'},'Save to my log')),
  h('h2',{id:'logged'},'My log'),
  warn.length?h('p',{class:'n urgent'},warn.join(' ')+' More than 2 can mean your asthma isn’t well controlled. Tell your doctor.'):null,
  S.breaths.length?h('div',{class:'row'},h('button',{onclick:e=>copy(report(),e.target)},'Copy for my doctor'),h('button',{onclick:()=>file('breathing-log.txt','text/plain',report())},'Save as a file')):h('p',{},'Nothing yet. A few entries help your doctor see a pattern.'),
  ...S.breaths.slice(0,60).map((b,n)=>h('div',{class:'entry'},h('p',{},h('strong',{},when(b.at)),h('br'),[b.bad,'inhaler: '+(PUFF[b.puff]||'').toLowerCase(),b.night&&'woke me up',...(b.set||[]),b.note].filter(Boolean).join(', ')),h('button',{class:'link','aria-label':'Remove entry from '+when(b.at),onclick:()=>{S.breaths.splice(n,1);again()}},'Remove'))),
  h('h2',{},'My asthma action plan'),h('p',{class:'soft'},'Copy the words from the plan your doctor gave you. If you don’t have one, ask for one at your next visit.'),
  input('When I’m well (every day)',S.plan.daily,v=>S.plan.daily=v,{area:1}),input('When it’s getting worse',S.plan.yellow,v=>S.plan.yellow=v,{area:1}),input('When it’s bad',S.plan.red,v=>S.plan.red=v,{area:1}),
  input('Person to call',S.plan.person,v=>S.plan.person=v),input('Their phone number',S.plan.phone,v=>S.plan.phone=v,{type:'tel'}),input('My doctor and their phone number',S.plan.doctor,v=>S.plan.doctor=v),
  h('p',{class:'soft'},'This page is not medical advice and doesn’t replace your doctor or your plan.'))}

/* ---------- Settings ---------- */
function settings(){const sw=(k,label)=>h('label',{class:'tick'},h('input',{type:'checkbox',checked:S[k],onchange:e=>{S[k]=e.target.checked;save();look()}}),h('span',{},label));
 const note=h('p',{role:'status'});
 $('settings').replaceChildren(h('h1',{},'Settings'),sw('plain','Plain, quiet screen'),sw('big','Bigger text'),window.speechSynthesis?sw('read','Read Nico’s replies out loud'):'',
  h('div',{style:'height:1.5rem'}),input('What Nico calls you',S.mem.name,v=>S.mem.name=v.trim().slice(0,30)),input('Emergency number where you live',S.mem.sos,v=>S.mem.sos=v.trim()||'911',{type:'tel'}),
  h('h2',{},'Your information'),canSave?h('p',{},'Everything you type stays in this browser, on this device. Nobody else gets it, including the people who made this page. Anyone who uses this device could open it, though.'):h('p',{class:'n urgent'},'This browser isn’t letting the page save anything, so it will be gone when you close it. Private browsing can cause this.'),
  h('p',{},'Browsers sometimes clear saved data, mostly on iPhone if you don’t open the page for a week. To avoid that, add this page to your home screen and save a copy now and then.'),
  h('div',{class:'row'},h('button',{onclick:()=>file('second-cup-backup.json','application/json',JSON.stringify(S))},'Save a copy'),
   h('button',{onclick:()=>$('pick').click()},'Bring back a copy'),h('input',{id:'pick',type:'file',accept:'.json,application/json',hidden:true,onchange:async e=>{try{const x=JSON.parse(await e.target.files[0].text());if(!x.mem||!x.log)throw 0;S=shape(x);save();look();talk();settings();$('settings').querySelector('[role=status]').textContent='Your copy is back.'}catch(_){note.textContent='That file isn’t a Second Cup copy. Nothing was changed.'}}}),
   h('button',{onclick:()=>{if(confirm('Erase everything on this page? Your talks, lists, log and plan will be gone. This can’t be undone.')){S=start();save();look();talk();location.hash='#talk'}}},'Erase everything')),note)}

/* ---------- Pages, reminders, start ---------- */
const PAGES={talk,day,calm,breath,settings};
function go(){const p=PAGES[location.hash.slice(1)]?location.hash.slice(1):'talk';stopPacer();clearInterval(sinceTimer);if(window.speechSynthesis)speechSynthesis.cancel();
 for(const k in PAGES)$(k).hidden=k!==p;document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+p?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));PAGES[p]();$('scroll').scrollTop=0}
function remind(){const late=[],r=Nico.due(S.mem,new Date(),1440,late);if(!r.length&&!late.length)return;save();
 const old=$('due').hidden?[]:[...$('due').querySelectorAll('p')];$('due').replaceChildren(h('div',{},old,late.map(x=>h('p',{},h('strong',{},'Missed: '+Nico.when(x)),' '+x.text)),r.map(x=>h('p',{},h('strong',{},Nico.clock(x.time)),' '+x.text))),h('button',{onclick:()=>$('due').hidden=true},'OK'));$('due').hidden=false}
let shown=today();
addEventListener('hashchange',go);setInterval(remind,15000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;remind();if(shown!==today()){shown=today();if(location.hash==='#day')day()}});
look();go();remind();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
