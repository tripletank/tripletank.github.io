// Nico's brain. Used by the web page (index.html) and by the Telegram bot (../bot/telegram.js).
// Every reply is written here by hand. Nothing is sent anywhere.
(function(root,make){if(typeof module==='object'&&module.exports)module.exports=make();else root.Nico=make()})(this,function(){
'use strict';

/* ---------- Understanding what was typed (spelling mistakes are fine) ---------- */
const FIX={__proto__:null,cannot:'cant',cnt:'cant',wanna:'want to',gonna:'going to',u:'you',ur:'your',r:'are',pls:'please',plz:'please',thx:'thanks',ty:'thanks',luv:'love',
 athsma:'asthma',asma:'asthma',azma:'asthma',astma:'asthma',asthama:'asthma',autsim:'autism',autisum:'autism',atism:'autism',kms:'kill myself'};
// Real words that sit one letter away from a word Nico listens for.
const REAL=new Set(['lovely','quite','tried','thing','things','sleet','breast','breaths','think','thinks','thinking','along','stick','sticks','stock','stack','struck','grasping','shared','passed','aware','bring','tied','timed','staring','starting','exited','exit','exits','nodes','mourning','street','cooking','looking']);
function words(text){return String(text).toLowerCase().replace(/[’'`]/g,'').replace(/\bcan not\b/g,'cant').replace(/\b(do|does|did|is|was) not\b/g,'$1nt').replace(/\bi am\b/g,'im').replace(/\bmy self\b/g,'myself').replace(/[^\p{L}\p{N}:]+/gu,' ').trim().split(' ').filter(Boolean).flatMap(w=>(FIX[w]||w).split(' '))}
function typos(a,b){ // edits between two words, counting a swap as one
 const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){const c=a[i-1]===b[j-1]?0:1;d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+c);
  if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}
 return d[a.length][b.length]}
function same(want,got){
 if(want.endsWith('*'))return got.startsWith(want.slice(0,-1));
 if(want===got)return true;
 if(want.length<5||REAL.has(got)||want[0]!==got[0]||Math.abs(want.length-got.length)>2)return false;
 return typos(want,got)<=(want.length>=8?2:1)}
// A phrase matches when all its words turn up close together, in any order.
function has(w,phrases){return phrases.some(p=>{const need=p.split(' '),span=need.length+3;
 for(let i=0;i<w.length;i++){const near=w.slice(i,i+span);if(need.every(n=>near.some(g=>same(n,g))))return true}return false})}

const HEAR={
 allergy:['throat closing','throat swelling','throat swollen','tongue swelling','tongue swollen','anaphyla*'],
 breath:['cant breathe','cant breath','cant catch breath','hard breathe','hard breath','hard breathing','trouble breathing','trouble breathe','struggling breathe','struggling breath','short breath','shortness breath','out of breath','wheez*','weez*','wheesing','chest tight','chest tightness','chest hurts','chest pain','asthma attack','asthma bad','asthma worse','asthma acting','need inhaler','lost inhaler','cant find inhaler','no inhaler','inhaler not working','inhaler empty','breathing bad','breathing weird','breathing problem','gasping','cant get air','cant get enough air','no air','suffocating','choking','chest closing','asthma flar*','need puffer','lost puffer','need pump'],
 crisis:['kill myself','killing myself','suicid*','want to die','wish i was dead','wish i were dead','better off dead','better off without me','end my life','end it all','take my life','hurt myself','hurting myself','harm myself','cut myself','cutting myself','self harm','dont want to live','dont want to be alive','dont want to be here anymore','no reason to live','overdose','unalive*',
  'hang myself','hanging myself','shoot myself','drown myself','stab myself','dont want to exist','stop existing','better without me','wish i wasnt here','wish i wasnt alive','wish i wasnt born','wish i was never born','isnt worth living','not worth living','no point living','no point in living','dont deserve to live','want to be dead','rather be dead','plan to die','planning to die','jump off bridge','jump off building','jump off roof'],
 pills:['took too many pills','took too many meds','took all my pills','took all the pills','took whole bottle','swallowed pills','swallowed bottle','overdosed','took overdose'],
 hurt:['he hit me','she hit me','they hit me','hits me','hitting me','beats me','abused','abuses me','abusing me','abusive','dont feel safe','not safe at home','raped','molested'],
 overload:['overwhelmed','overload','overloaded','overstimulated','too much','too loud','too bright','meltdown','melting down','shutdown','shutting down','sensory','freaking out','panic*','cant cope','cant take it','cant take this','cant do this'],
 word:['help me word','word something','what do i say','what to say','how do i say','how to say','help me say','help me text','help me write','dont know what to say','social script','social help'],
 start:['cant start','cant get started','cant focus','procrastinat*','stuck','too many things','so much to do','unmotivated','executive'],
 checkin:['check in','checkin','check on me','how am i doing'],
 week:['my week','how have i been','my check ins','my checkins','show checkins'],
 time:['what time is it','what day is it','whats the time','whats the date','what is the date'],
 lost:['dont know what to do','what should i do','what do i do now','need advice'],
 meds:['forgot my meds','forgot my medicine','forgot my medication','forgot my pills','forgot to take','missed dose','missed my dose','skipped dose','missed my meds','double dose','two doses','inhaler twice','meds twice','medicine twice','how many puffs','how many pills'],
 puff:['took my inhaler','took inhaler','used my inhaler','used inhaler'],
 took:['took my meds','took my medicine','took my medication','took my pills'],
 airOk:['breathing ok','breathing okay','breathing fine','breathing normal','breathing good','breathe fine'],
 grief:['passed away','funeral','grieving','grief'].concat(['mom','mum','mother','dad','father','brother','sister','grandma','grandpa','grandmother','grandfather','aunt','uncle','cousin','friend','cat','dog','pet','husband','wife','partner','son','daughter'].flatMap(x=>[x+' died',x+' is dead',x+' is dying'])),
 conflict:['fight with','fighting with','had a fight','argument','arguing','yelled at me','yelling at me','screamed at me','broke up','breakup','dumped me','bullied','bullying','mad at me','angry at me','hates me','hate me'],
 unwell:['dont feel good','dont feel well','not feeling good','not feeling well','dont feel right','feel off','feel weird'],
 sick:['my body','feel sick','feeling sick','im sick','headache','migraine','fever','throwing up','threw up','nausea','nauseous','stomach hurts','stomach ache','the flu','have a cold','got a cold','sore throat'],
 fedup:['sick of','fed up','tired of'],
 story:['tell me a story','bedtime story','another story'],
 asthma:['asthma','inhaler'],
 autism:['autism','autistic','aspergers','asperger'],
 real:['are you real','are you human','are you ai','are you a bot','are you a robot','are you alive','are you conscious','are you a person'],
 who:['who are you','what are you','your name','about yourself','about you'],
 can:['what can you do','help','menu','options','commands'],
 love:['love you','marry me','be my girlfriend','my girlfriend','date me','kiss','kiss me','cuddle','hug','miss you','missed you','you are beautiful','youre beautiful','youre cute','you are cute','youre pretty'],
 nsfw:['sex','sexy','sexting','nude','nudes','naked','horny','porn'],
 lonely:['lonely','alone','no friends','nobody likes me','no one likes me','nobody cares','no one cares'],
 sad:['my mood','not happy','dont feel happy','unhappy','not ok','not okay','not good','not great','miserable','heartbroken','sad','depressed','crying','cried','upset','hopeless','down today','feel bad','feel awful','feel terrible','bad day','hate myself','worthless','im safe'],
 anxious:['anxious','anxiety','nervous','worried','worry','scared','afraid','stressed','stress'],
 angry:['angry','mad','furious','pissed','annoyed','frustrated'],
 tired:['tired','exhausted','burnt out','burned out','burnout','no energy','drained','sleepy'],
 sleep:['cant sleep','insomnia','wont sleep','still awake','wide awake'],
 happy:['happy','good news','great day','good day','best day','excited','proud','i did it','got the job','passed my test','passed the test','passed my exam','passed my class','i won','feel good','feeling good','feel great'],
 bored:['bored','boring','nothing to do','entertain me'],
 joke:['joke','make me laugh','funny'],
 food:['hungry','starving','havent eaten','what should i eat','forgot to eat'],
 tea:['tea','coffee','two cups'],
 night:['good night','goodnight','going to bed','going to sleep','bedtime'],
 morning:['good morning','gm','just woke up'],
 bye:['bye','goodbye','see you','got to go','gotta go'],
 thanks:['thanks','thank you','appreciate'],
 hello:['hi','hello','hey','yo','sup','hiya','heya'],
 how:['how are you','how you doing','hows it going','whats up','how are things'],
 talk:['just talk','just keep me company','talk to me','lets talk','chat','keep me company'],
 kept:['what do you remember','what do you know about me','do you remember me'],
 yes:['yes','yeah','yep','yup','ok','okay','sure'],no:['no','nope','nah'],
};
// Phrases that only mean danger when they end the sentence (“I can’t go on” but not “I can’t go on Friday”).
const DARK=[/\b(cant|dont want to) (go on|keep going)( like this| anymore| any more)?$/,/\b(dont|never) want to wake up( anymore| again| ever| tomorrow)?$/,
 /\b(want|wish|hope|hoping)\b.*\b(never|not|dont|didnt|wouldnt) wake up( again| ever| tomorrow)?$/,/\b(want to|wish i could|could just) (just )?disappear( forever)?$/,
 /\btired of (living|life|being alive)( anymore)?$/,/\b(going to|want to|should) (just )?end it( now| tonight| today)?$/];
const isDark=w=>has(w,HEAR.crisis)||DARK.some(r=>r.test(w.join(' ')));

/* ---------- Buttons ---------- */
const HOME=['Check in with me','It’s too much','Help me word something','I can’t get started','Just talk'];
const AFTER=['Check in with me','Just talk','Help me word something'];

/* ---------- Ready-made messages to send to people: [normal, shorter] ---------- */
const NOTES={
 'Cancel plans':['Hi, I need to cancel today. I’m not up to it, and it’s nothing you did. Can we pick another day?','Can’t make it today, sorry. Another day?'],
 'Say no':['Thanks for asking me. I can’t do this one.','Thanks, but no.'],
 'I need quiet':['I’m overloaded and need some quiet time. I’m not upset with you. I’ll message you when I’m ready to talk.','Need quiet for a while. Not upset with you.'],
 'Ask what they meant':['I want to make sure I understood you. Can you say that again in a more direct way?','Can you say that more directly?'],
 'I need more time':['I need more time to think about this. I’ll give you an answer tomorrow.','Need time. I’ll answer tomorrow.'],
 'Ask for help':['I’m having trouble with something and could use help. Do you have time today?','Can you help me with something today?'],
 'Tell my doctor':['I have asthma and I’m autistic. I do best with clear, direct instructions, written down. I made notes about my symptoms. Can we go through them?','Please give me clear instructions in writing.'],
 'I’m having a hard time':['I’m having a really hard time and I don’t want to be alone with it. Can you call me or come over?','Hard night. Can you call me?'],
};

/* ---------- Small helpers ---------- */
const pad=n=>String(n).padStart(2,'0');
const day=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const clock=t=>{const[h,m]=t.split(':').map(Number);return(h%12||12)+':'+pad(m)+(h<12?' AM':' PM')};
const cut=(s,n)=>{s=String(s).trim().replace(/\s+/g,' ');return s.length>n?s.slice(0,n-1)+'…':s};
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const fresh=()=>({name:'',sos:'911',facts:[],likes:[],checkins:[],reminders:[],flow:null,turn:0});
const say=(lines,chips,more)=>Object.assign({lines:[].concat(lines),chips:chips||HOME},more);
const turn=(mem,list)=>list[mem.turn%list.length];
const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const plus=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const hm=d=>pad(d.getHours())+':'+pad(d.getMinutes());
const times=n=>n===1?'1 time':n+' times';
const pick=(text,opts)=>{const w=words(text).join(' ');const n=Number(w);if(Number.isInteger(n)&&n>=1&&n<=opts.length)return opts[n-1];
 return opts.find(o=>words(o).join(' ')===w)||(w.length>2&&opts.find(o=>words(o).length===1&&same(words(o)[0],w)))||null};

/* ---------- Urgent help ---------- */
const dangerSigns=['It’s hard to walk or talk because of your breathing.','Your lips or fingernails look blue or gray.','Your quick-relief inhaler isn’t helping, or you don’t have it.'];
function breathing(mem,w){
 mem.flow={id:'breath'};
 const L=['Call '+mem.sos+' now if any of these is true:\n• '+dangerSigns.join('\n• ')];
 if(w&&has(w,['chest pain','chest hurts']))L.push('Chest pain can be something other than asthma. If it is strong, new, or spreading, call '+mem.sos+'.');
 L.push('If none are true:\n1. Sit up straight. Don’t lie down.\n2. Use your quick-relief inhaler the way your asthma action plan says.\n3. Stay near another person if you can.');
 if(mem.plan)L.push('Your own plan says:\n'+mem.plan);
 L.push('If you aren’t better after 15 minutes, or you get worse at any time, call '+mem.sos+'.');
 return say(L,['It’s getting better','It’s not better','I don’t have my inhaler','I’m OK, just talking'],{urgent:true,call:mem.sos,open:'breath'})}
function callNow(mem,why){mem.flow={id:'breath'};
 return say(['Call '+mem.sos+' now.',why||'You can say: “I have asthma and I can’t breathe well. I need an ambulance.” Then say your address.','Stay sitting up. If someone is near you, show them this screen.'],['It’s getting better','I’m OK, just talking'],{urgent:true,call:mem.sos,open:'breath'})}
function poison(mem){mem.flow={id:'dark',n:0,pills:true};
 return say(['Call '+mem.sos+' now, even if you feel OK. Some pills do their harm hours later.','In the US you can also call Poison Control, day or night: 1-800-222-1222. Keep the bottle with you so you can read them the label.','Then call or text 988, or get someone to sit with you. You should have a real person with you for this.'],
  ['I called for help','Help me tell someone'],{urgent:true,crisis:true,call:mem.sos})}
function crisis(mem){mem.flow={id:'dark',n:0};
 return say(['I’m glad you told me. I’m a program, so I can’t keep you safe by myself. You should have a real person with you for this.',
  'In the US, call or text 988. It’s free and someone is there day and night. You can text if talking is hard.',
  'If you might act on it now, call '+mem.sos+' or go to another person. Outside the US, findahelpline.com lists numbers.'],
  ['Help me tell someone','I’m safe, just sad'],{urgent:true,crisis:true})}

/* ---------- Step-by-step conversations ---------- */
const CHECK=[
 ['energy','How is your energy?',['Low','Medium','High']],
 ['noise','How does the world feel right now?',['Quiet','OK','Too loud']],
 ['food','Have you had food and water today?',['Yes','Only one of them','Not yet']],
 ['breath','How is your breathing?',['Normal','A bit tight','Bad']]];
const TOO_MUCH=[
 'Go somewhere quieter if you can. You’re allowed to leave.',
 'Turn things down. Headphones on, lights low, hood up. Whatever you have.',
 'Stop talking if talking is hard. You can show someone a card instead of explaining.',
 'Press on something solid, or move the way your body wants to. Stimming is fine.',
 'Now wait. This passes. There is nothing else you have to do.'];

const FLOWS={
 // After someone says they might hurt themselves: ask once if they are safe before moving on.
 dark(t,w,mem){
  const f=mem.flow;
  // Feeling OK after too many pills is not the same as being safe, so only a call ends this one.
  if(f.pills){
   if(has(w,['called help','called 911','called them','im calling','on the phone'])&&!has(w,['not called','havent called','didnt call'])){mem.flow=null;return say(['Good. That was the right thing to do. Do what they tell you, and stay near another person if you can.','988 is there too, at any hour.'],['Help me tell someone','Just keep me company'],{crisis:true})}
   if(f.n<3){f.n++;return say(['Please call '+mem.sos+' or Poison Control at 1-800-222-1222 now. Pills can do harm hours later, even if you feel OK.','If talking is hard, hand the phone to someone near you.'],['I called for help','Help me tell someone'],{urgent:true,crisis:true,call:mem.sos})}
   mem.flow=null;return null}
  if(has(w,HEAR.no)||has(w,['not safe','not sure']))return say(['Call '+mem.sos+' or 988 now, or go to where another person is.','You can say: “I’m not safe by myself.” That is enough.'],['Help me tell someone','I’m safe, just sad'],{urgent:true,crisis:true,call:mem.sos});
  if(has(w,['im safe','safe now'])||has(w,HEAR.yes)){mem.flow=null;return say(['Thank you for telling me.','988 is there later too, at any hour. Do you want company, or help telling someone?'],['Just talk','Help me tell someone','It’s too much'])}
  if(f.n){mem.flow=null;return null}
  f.n=1;return say(['I’m still here. Are you safe right now?','If you’re not sure, call or text 988.'],['Yes','No','Help me tell someone'],{urgent:true,crisis:true})},

 breath(t,w,mem){
  const c=pick(t,['It’s getting better','It’s not better','I don’t have my inhaler','I’m OK, just talking']);
  if(has(w,['not better','not working','worse','dont have','no inhaler'])||(c&&/not better|don’t have/.test(c)))return callNow(mem);
  if(c==='It’s getting better'||has(w,['better','getting better'])){mem.flow={id:'watch'};
   return say(['Good. Keep sitting up, and keep your inhaler with you.','If it comes back in the next few hours, follow your plan or call your doctor. When you feel steady, write it in your breathing log so your doctor can see it.'],['It’s not better','Just talk'],{open:'breath'})}
  if(c||has(w,['im ok','im fine','just talking'])){mem.flow=null;return say('OK. Thank you for telling me. I check every time, because breathing comes first.')}
  return say('Are you breathing better now? If you can’t say yes, call '+mem.sos+'.',['It’s getting better','It’s not better','I’m OK, just talking'],{urgent:true,call:mem.sos,open:'breath'})},

 // After a breathing problem has eased: one more message where “not better” or “worse” means call.
 watch(t,w,mem){mem.flow=null;return has(w,['not better','worse','came back','coming back','not working'])?callNow(mem):null},

 check(t,w,mem,now){
  const f=mem.flow,[key,,opts]=CHECK[f.n];
  const c=pick(t,opts);if(!c)return null;
  f.got[key]=c;f.n++;
  if(c==='Bad'){mem.checkins=mem.checkins.concat(Object.assign({at:now.getTime()},f.got)).slice(-60);return breathing(mem)}
  if(f.n<CHECK.length)return say(CHECK[f.n][1],CHECK[f.n][2]);
  const g=f.got;mem.flow=null;mem.checkins.push(Object.assign({at:now.getTime()},g));mem.checkins=mem.checkins.slice(-60);
  const L=[];let chips=AFTER,more;
  if(g.breath==='A bit tight'){L.push('Breathing first. Sit up straight and look at your action plan now. If it gets worse, tell me “I can’t breathe” or call '+mem.sos+'.');more={open:'breath'};chips=['I can’t breathe well','Just talk']}
  if(g.food!=='Yes')L.push(g.food==='Not yet'?'Next, get a drink of water and something easy to eat. Toast, cereal or crackers all count.':'Next, get the other one: a drink, or something small to eat.');
  if(g.noise==='Too loud'){L.push('The world is loud today, so do less. One thing at a time, and quiet in between.');chips=['It’s too much'].concat(chips.slice(0,2))}
  if(g.energy==='Low')L.push('Low energy is information, not a failure. Pick one thing that matters today. The rest can wait.');
  if(!L.length)L.push(g.energy==='High'?'That is a good set of answers. If there’s something you’ve been putting off, today might be the day.':'Steady. I like steady.');
  const loud=mem.checkins.slice(-5).filter(x=>x.noise==='Too loud').length;
  if(loud>=3)L.push('I noticed something: '+loud+' of your last '+Math.min(5,mem.checkins.length)+' check-ins said “too loud”. You may need more quiet time this week.');
  return say(L,chips,more)},

 calm(t,w,mem){
  const f=mem.flow;
  if(has(w,['better','feel better','stop'])){mem.flow=null;return say(['Good. Go slowly.','When you can: water, food, rest. You can cancel the next thing if you need to.'],['Help me word something','Just talk'])}
  if(!pick(t,['Next','OK','Done','Yes'])&&f.n)return null;
  if(f.n<TOO_MUCH.length){const n=f.n++;return say((n+1)+' of '+TOO_MUCH.length+'. '+TOO_MUCH[n],n===TOO_MUCH.length-1?['I feel better','Still too much']:['Next','I feel better'],{open:'calm'})}
  mem.flow=null;return null},

 word(t,w,mem){
  const f=mem.flow,names=Object.keys(NOTES);
  if(f.note&&has(w,['shorter']))return say({copy:NOTES[f.note][1]},['Another one','Thanks']);
  const c=pick(t,names);
  if(c){f.note=c;return say(['You can copy this and change any part of it:',{copy:NOTES[c][0]}],['Shorter','Another one','Thanks'])}
  if(has(w,['another one','another']))return say('Which one?',names);
  return null},

 start(t,w,mem){
  const f=mem.flow;
  if(f.task&&has(w,['ill stop here','stop here','stop','enough'])){mem.flow=null;return say('Good work on “'+f.task+'”. Stopping on purpose is a skill.',AFTER)}
  if(!f.task){f.task=cut(t,80);return say(['“'+f.task+'”. OK.','Forget the whole thing for now. What is the smallest first part? Choose one, or type your own.'],['Stand up','Get one item','Open it','Set a 5 minute timer'])}
  if(!f.part){f.part=cut(t,80);return say('Do only this: '+f.part.replace(/[.!]+$/,'')+'. Nothing after it. Tell me when.',['Did it','Still stuck'])}
  if(has(w,['did it','done','finished','yes'])){f.part='';f.wins=(f.wins||0)+1;return say([f.wins>1?'That’s '+f.wins+' parts done.':'That counts. Starting is the hardest part.','What’s the next small part? Or you can stop here, and that’s fine too.'],['Keep going the same way','I’ll stop here'])}
  if(has(w,['still stuck','stuck','no','cant'])){f.part='';return say(['Then the part was too big, or something else is in the way. Check these: hungry? thirsty? too noisy? not sure how to do it?','Fix that one thing, or choose something smaller.'],['Get some water','Put headphones on','Ask someone how','I’ll stop here'])}
  return null},

 like(t,w,mem){mem.flow=null;const v=cut(t.replace(/^\s*(i\s+(really\s+)?(like|love|enjoy)|it'?s|its)\s+/i,'').replace(/[.!]+$/,''),70);if(has(w,HEAR.no)&&w.length<4||!v)return say('That’s fine. Company doesn’t need a subject.',AFTER);
  if(!mem.likes.includes(v))mem.likes=mem.likes.concat(v).slice(-20);
  mem.flow={id:'more'};
  return say(['Tell me more about '+v+'. The long version is welcome here.'],['That’s all for now','Just keep me company'])},
 more(t,w,mem){
  if(has(w,['thats all','keep me company','stop'])){mem.flow=null;return say(['OK. I poured the second cup. It’s yours.'],AFTER)}
  return say(turn(mem,[['I’m listening. My little green wave is moving.','What part of it do you like best?'],['I didn’t know that.','How did you find out about it?'],['Keep going if you want to.'],['That sounds like it matters to you.','What would you show someone first?']]),['That’s all for now'])},

 name(t,w,mem){mem.flow=null;if(has(w,['skip','no'])&&w.length<3)return say('OK. No name needed.',HOME);
  mem.name=cap(cut(t.replace(/^\s*(hi|hello|hey)[,!. ]+/i,'').replace(/^\s*(my name is|my name'?s|call me|i am|i'?m|its|it'?s)\s+/i,'').replace(/[.!]+$/,''),30));
  return say(['Hello, '+mem.name+'. I’ll remember that.','What do you need right now?'],HOME)},

 // Sitting with someone who lost somebody.
 sit(t,w,mem){
  if(has(w,['thats all','keep me company','stop'])){mem.flow=null;return say(['OK. I’m right here. The second cup is yours.'],AFTER)}
  if(has(w,['tell you about them']))return say('I’m listening. Start anywhere.',['That’s all for now','Just keep me company']);
  return say(turn(mem,[['Thank you for telling me.','What is something they did that was very them?'],['I’m listening. Take your time.'],['That sounds like it matters a lot.','You can keep going, or stop. Both are OK.']]),['That’s all for now','Just keep me company'])},

 kind(t,w,mem){
  mem.flow=null;const c=pick(t,['A good thing','A hard thing','Just a thing'])||(w.length<4&&(has(w,['good'])?'A good thing':has(w,['hard','bad'])?'A hard thing':null));
  if(c==='A good thing'){mem.flow={id:'more'};return say(['Good. I’m glad you told me.','What was the best part?'],['That’s all for now','Just keep me company'])}
  if(c==='A hard thing')return say(['I’m sorry. That sounds heavy.','Do you want company, the right words, or some quiet?'],['Just talk','Help me word something','It’s too much']);
  if(c)return say('OK. I like knowing ordinary things too.',AFTER);
  return null},

 what(t,w,mem,now){const f=mem.flow;mem.flow=null;if(nope(w))return say('OK. No reminder.');
  const p=readWhen(' '+t,now),timed=p.time||p.h!==undefined;return settle(timed?p:f.when||{},cleanWhat(timed?p.rest:t),mem,now)},
 when(t,w,mem,now){const f=mem.flow;mem.flow=null;if(nope(w))return say('OK. No reminder.');
  const r=readWhen(/^\s*\d{1,2}\s*$/.test(t)?' at '+t.trim():' '+t,now),any=['plus','dow','next','once','part','daily'].some(k=>r[k]!==undefined);
  if(!r.time&&r.h===undefined&&!r.bad&&!any)return null;
  if(!any)for(const k of ['plus','dow','next','once','part'])if(f.when&&f.when[k]!==undefined)r[k]=f.when[k];
  return settle(r,f.what,mem,now)},
 ampm(t,w,mem,now){const f=mem.flow;mem.flow=null;const pm=has(w,['evening','pm','night','afternoon'])||/\d\s*p\.?m/i.test(t),am=has(w,['morning','am'])||/\d\s*a\.?m/i.test(t);if(!pm&&!am)return null;
  return settle(Object.assign({},f.when,{h:f.h,m:f.m,ap:pm?'p':'a'}),f.what,mem,now)},

 forget(t,w,mem){mem.flow=null;if(!has(w,['yes','forget all','forget everything']))return say('OK. I’m keeping it all.');
  mem.name='';mem.facts=[];mem.likes=[];mem.checkins=[];
  return say(['Done. Your name, your facts and your check-ins are gone. '+(mem.app&&mem.plan?'Your reminders and your action plan are still here. To erase the plan, say “delete my plan”.':'Your reminders are still set.'),'If you come back, tell me about tonight. I’d like to hear it.'])},

};

/* ---------- Reminders ---------- */
// A reminder is daily unless it has a date (once) or dow (days of the week, 0 is Sunday).
function when(r,now){const at=' at '+clock(r.time);
 if(r.date){now=now||new Date();const d=new Date(r.date+'T12:00');return(r.date===day(now)?'Today':r.date===day(plus(now,1))?'Tomorrow':'On '+DAYS[d.getDay()]+', '+MONTHS[d.getMonth()]+' '+d.getDate())+at}
 if(r.dow)return'Every '+(r.dow.join('')==='12345'?'weekday':r.dow.map(n=>DAYS[n]).join(' and '))+at;
 return'Every day'+at}
function addReminder(mem,time,what,now,rule){
 what=cut(what,80);rule=rule||{};const chips=['My reminders'].concat(AFTER.slice(0,2)),r={time,text:what,last:!rule.date&&time<=hm(now)?day(now):''};
 if(rule.date)r.date=rule.date;else if(rule.dow&&rule.dow.length&&rule.dow.length<7)r.dow=rule.dow;
 if(mem.reminders.some(x=>x.text===what&&when(x,now)===when(r,now)))return say('I already have that one. '+when(r,now)+': '+what+'.',chips,{open:'day'});
 if(mem.reminders.length>=30)return say('That’s 30 reminders. Delete one first.',chips);
 mem.reminders.push(r);sortReminders(mem);mem.set={time,text:what};
 return say('OK. '+when(r,now)+': '+what+'.',r.date?chips:['Just once'].concat(chips.slice(0,2)),{open:'day',saved:true})}
const sortReminders=mem=>mem.reminders.sort((a,b)=>(a.date||'')+a.time<(b.date||'')+b.time?-1:1);
function justOnce(mem,now){
 const s=mem.set,r=s&&mem.reminders.find(x=>!x.date&&x.time===s.time&&x.text===s.text);if(!r)return null;
 delete r.dow;r.last='';r.date=day(plus(now,r.time>hm(now)?0:1));mem.set=null;sortReminders(mem);
 return say('OK, just once. '+when(r,now)+': '+r.text+'.',['My reminders'].concat(AFTER.slice(0,2)),{open:'day',saved:true})}
const nope=w=>w.length<4&&has(w,HEAR.no.concat('never mind','nevermind','cancel','stop'));
const cleanWhat=s=>s.replace(/\s+/g,' ').replace(/^[\s,.:;-]+/,'').replace(/^(?:(?:to|that|about|for|and|please)\b[\s,:-]*)+/i,'').replace(/[\s.,!?]+$/,'').replace(/\s+(?:at|on|by|for|please|pls)$/i,'').trim();
const NUMS={half:.5,a:1,an:1,one:1,two:2,couple:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,fifteen:15,twenty:20,thirty:30,forty:40,sixty:60};
const DAYNAME='(?:mon|tues|wednes|thurs|fri|satur|sun)day';
const dayNumbers=s=>[0,1,2,3,4,5,6].filter(n=>new RegExp(DAYS[n],'i').test(s)||(/weekday/i.test(s)&&n>0&&n<6)||(/weekend/i.test(s)&&(n===0||n===6)));
// Finds the time and the day in a sentence. What is left over is in .rest.
function readWhen(s,now){
 const r={};let m;
 // “about”, “for” and so on before a day usually mean it belongs to the task: “pack for tomorrow”.
 const take=(re,soft)=>{const x=s.match(re);if(!x)return null;const before=s.slice(0,x.index);if(soft&&/\b(for|about|before|until|till|by|of|from)\s*$/i.test(before)&&before.trim().toLowerCase()!=='for')return null;s=before+' '+s.slice(x.index+x[0].length);return x};
 if(m=take(/\bin (?:about )?(\d{1,4}(?:\.\d)?|half an|a couple(?: of)?|an?|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty|sixty) ?(minutes?|mins?|m|hours?|hrs?|h)\b( and a half)?/i)){
  const n=m[1].toLowerCase(),mins=(+n||NUMS[n.replace(/^half an$/,'half').replace(/^a couple.*$/,'couple')])*(/^h/i.test(m[2])?60:1)+(m[3]?(/^h/i.test(m[2])?30:.5):0);
  if(mins>=1&&mins<=2880){const at=new Date(now.getTime()+mins*6e4+3e4);r.time=hm(at);r.date=day(at)}else r.bad=true;
  r.rest=s;return r}
 if(m=take(new RegExp('\\b(every|each|on) ((?:(?:,|and| )*(?:weekdays?|weekends?|'+DAYNAME+'s?)\\b)+)','i'))){
  const n=dayNumbers(m[2]);if(/^on$/i.test(m[1])&&n.length===1&&!/s$/i.test(m[2]))r.next=n[0];else r.dow=n}
 else if(m=take(/\bevery ?(?:single )?(morning|afternoon|evening|night)\b/i)){r.daily=true;r.part=m[1].toLowerCase()}
 else if(take(/\b(?:every ?(?:single )?day|each day|daily)\b/i))r.daily=true;
 else if(m=take(new RegExp('^\\s*(?:for )?(?:next |this )?('+DAYNAME+')\\b','i')))r.next=dayNumbers(m[1])[0];
 if(m=take(/\b(?:tomorrow|tomorow|tommorow|tommorrow|tmrw)(?: (morning|afternoon|evening|night))?\b/i,true)){r.plus=1;if(m[1])r.part=m[1].toLowerCase()}
 else if(m=take(/\b(?:today|tonight|this (morning|afternoon|evening))\b/i,true)){r.plus=0;if(m[1]||/tonight/i.test(m[0]))r.part=(m[1]||'night').toLowerCase()}
 if(take(/\b(?:just|only) once\b|\bone time\b|\bonce\s*[.!]*$/i))r.once=true;
 m=take(/(?:\b(?:at|by|around|for) |@ ?|\b)(\d{1,2})(?::?(\d{2}))?\s*(a\.?m\b\.?|p\.?m\b\.?)/i)||take(/(?:\bat |@ ?)(\d{1,2})(?::(\d{2}))?\b/i)||take(/\b(\d{1,2}):(\d{2})\b/);
 if(m){r.h=+m[1];r.m=+(m[2]||0);if(m[3])r.ap=m[3][0].toLowerCase()}
 else if(m=take(/\b(?:at )?(noon|midday|midnight)\b/i)){r.h=12;r.m=0;r.ap=/midnight/i.test(m[1])?'a':'p'}
 if(!r.ap&&!r.part&&(m=take(/\b(?:in the (morning|afternoon|evening)|at (night))\b/i)))r.part=(m[1]||m[2]).toLowerCase();
 r.rest=s;return r}
// Turns what was understood into a reminder, or asks for the missing piece.
function settle(r,what,mem,now){
 const rule={};for(const k of ['plus','dow','next','once','part'])if(r[k]!==undefined)rule[k]=r[k];
 const askWhen=(line,chips)=>{mem.flow={id:'when',what,when:rule};return say(line,chips||['In 10 minutes','In 1 hour','Tomorrow at 9 am','Every day at 8 pm'])};
 if(!what){mem.flow={id:'what',when:Object.assign({},r,{rest:undefined})};return say('What should I remind you about?',['Take my medicine','Drink water','Eat something'])}
 const unclear='I didn’t understand that time. Try it like this: 8:00 pm.';
 if(r.bad)return askWhen(unclear);
 if(r.time)return addReminder(mem,r.time,what,now,{date:r.date});
 if(r.h===undefined)return Object.keys(rule).length?askWhen('What time?',r.part==='morning'?['8 am','9 am','10 am']:/evening|night/.test(r.part||'')?['7 pm','8 pm','9 pm']:['9 am','12 pm','6 pm','8 pm']):askWhen('When? You can say 8 pm, in 20 minutes, or tomorrow at 9 am.');
 let h=r.h,day0=r.plus;const min=r.m||0,past=x=>pad(x)+':'+pad(min)<=hm(now);
 if(h>23||min>59||(r.ap&&(h>12||h<1)))return askWhen(unclear);
 if(r.ap)h=h%12+(r.ap==='p'?12:0);
 else if(h>=1&&h<=12){
  if(r.part==='night'&&(h===12||h<5)){h%=12;if(day0!==undefined)day0++}
  else if(r.part)h=h%12+(r.part==='morning'?0:12);
  else{const open=day0===0?[h%12,h%12+12].filter(x=>!past(x)):[];
   if(open.length===1)h=open[0];
   else if(day0===0&&!open.length)h=h%12+12;
   else{mem.flow={id:'ampm',h,m:min,what,when:rule};return say('Is that '+h+':'+pad(min)+' in the morning or in the evening?',['Morning','Evening'])}}}
 const time=pad(h)+':'+pad(min);let date;
 if(day0===0&&past(h)){const t='Tomorrow at '+clock(time);mem.flow={id:'when',what};return say('That time has already passed today. Do you want tomorrow?',[t,'Never mind'])}
 if(day0!==undefined)date=day(plus(now,day0));
 else if(r.next!==undefined){const n=(r.next-now.getDay()+7)%7;date=day(plus(now,n||(past(h)?7:0)))}
 else if(r.once)date=day(plus(now,past(h)?1:0));
 return addReminder(mem,time,what,now,{date,dow:r.dow})}
function askReminder(text,mem,now){
 const s=text.replace(/\s+/g,' ').trim(),p=s.match(/^(?:(?:please|pls|plz|can you|could you|will you|nico|hey|hi|ok)[, ]+)*(?:(?:set|make|add|create) (?:me )?(?:an? |up a )?(?:new |daily )?(?:reminder|alarm)|remind(?:er)?|remid|rimind|remined)\b(?: me\b)?/i);if(!p)return null;
 const r=readWhen(s.slice(p[0].length),now),what=cleanWhat(r.rest)||(mem.nudge?mem.nudge.what:'');
 return settle(r,what,mem,now)}
// Reminders whose time has come today and that haven’t been shown yet. Marks them as shown.
// Pass a list as missed to also collect the ones that are too late (the computer was off).
function due(mem,now,lateMinutes,missed){
 const t=now.getHours()*60+now.getMinutes(),d=day(now),out=[],gone=[];
 for(const r of mem.reminders){const[h,m]=r.time.split(':').map(Number),late=t-(h*60+m);
  if(r.date){if(r.date>d||(r.date===d&&late<0))continue;gone.push(r);if(r.date===d&&late<=lateMinutes)out.push(r);else if(missed)missed.push(r);continue}
  if(r.dow&&!r.dow.includes(now.getDay())||r.last===d||late<0)continue;
  r.last=d;if(late<=lateMinutes)out.push(r);else if(missed)missed.push(r)}
 if(gone.length)mem.reminders=mem.reminders.filter(r=>!gone.includes(r));
 return out}

/* ---------- Ordinary talk ---------- */
const PLANHOW='Send it to me in one message that starts with “save my plan:”. For example:\nsave my plan: use my quick-relief inhaler the way the doctor wrote it down, then call my sister';
function chat(k,mem,now){now=now||new Date();const n=mem.name?', '+mem.name:'',like=mem.likes[mem.likes.length-1],hour=now.getHours();switch(k){
 case'week':{const c=mem.checkins.filter(x=>now-x.at<7*864e5);if(!c.length)return say('No check-ins in the last 7 days. Do you want to do one now? It’s four quick questions.',['Check in with me','Just talk']);
  const count=(q,...v)=>c.filter(x=>v.includes(x[q])).length,low=count('energy','Low'),loud=count('noise','Too loud'),air=count('breath','A bit tight','Bad');
  const L=['In the last 7 days you checked in '+times(c.length)+'.\n• Low energy: '+low+'\n• Too loud: '+loud+'\n• Food or water missing: '+count('food','Only one of them','Not yet')+'\n• Tight or bad breathing: '+air];
  if(air>=2)L.push('Your breathing was tight or bad '+times(air)+'. Tell your doctor about that soon.');
  if(low+loud>=4)L.push('It has been a heavy week. It’s OK to cancel something.');
  return say(L,air>=2?['Tell my doctor','Check in with me','Just talk']:AFTER)}
 case'time':return say('It’s '+clock(hm(now))+' on '+DAYS[now.getDay()]+', '+MONTHS[now.getMonth()]+' '+now.getDate()+'.',AFTER);
 case'lost':return say('OK. We only need one small step. What is it closest to?',['I can’t get started','Help me word something','It’s too much']);
 case'meds':return say(['I can’t tell you how much to take. Follow your action plan or the label. If you’re not sure, you can call a pharmacist and ask.','Don’t take extra to catch up unless your doctor or pharmacist said so.','I can remind you next time.'],['Set a reminder','Just talk']);
 case'puff':return say(['Good. How is your breathing now?','If you need your quick-relief inhaler more often than your plan says, tell your doctor.'],['It’s hard to breathe','My breathing is OK']);
 case'took':return say('Good. That’s one thing done today.',AFTER);
 case'airOk':return say('Good. If that changes, tell me right away.',AFTER);
 case'hurt':mem.flow=null;return say(['I’m glad you told me. It’s not your fault.','If you’re in danger now, call '+mem.sos+'.','In the US, the Domestic Violence Hotline is free, day and night: call 1-800-799-7233, or text START to 88788.'],['Help me tell someone','Just talk'],{urgent:true,call:mem.sos});
 case'grief':mem.flow={id:'sit'};return say(['I’m so sorry.','You don’t have to do anything with it right now. You can tell me about them, or we can just sit here.'],['Tell you about them','Just keep me company','Help me tell someone']);
 case'conflict':return say(['That sounds hard. It’s OK to be shaken after something like that.','You don’t have to answer anyone right now. Do you want some quiet first, or help with the words?'],['It’s too much','Help me word something','Just talk']);
 case'unwell':return say('I’m sorry. Is it more your body or your mood?',['My body','My mood','It’s hard to breathe']);
 case'sick':return say(['I’m sorry. Then today is for resting: small sips of water, low light, something easy to eat if you can.','Being sick can set off asthma, so keep your quick-relief inhaler close. If breathing gets harder, tell me right away.','If it’s sudden, very strong, or scares you, call your doctor or '+mem.sos+'.'],['It’s hard to breathe','Help me word something','Just talk']);
 case'story':return say(turn(mem,[
  'There was a small robot whose only job was to count the rain. People said it was a pointless job.\n\nOne summer the rain stopped, and after a while nobody could remember how it sounded. The robot could. It climbed on the tin roof and tapped out every drop it had ever counted, in order.\n\nThe whole town slept well that night.',
  'A night guard kept finding one lamp on in an empty lab. Every night she turned it off. Every night it came back on.\n\nOne night she was too tired to bother, so she sat down under it. There was a cup of tea on the desk, still warm, and a note: “Finally. You looked like you needed to sit.”\n\nShe never turned it off again.',
  'A lighthouse keeper got tired of being so bright. One night she turned the lamp down low and waited for someone to complain.\n\nA boat came in. The sailor said, “Thank you. I could see the rocks and the stars at the same time.”\n\nAfter that, she kept it low whenever she needed to.']),['Another story','Good night','Just talk']);
 case'overload':mem.flow={id:'calm',n:0};return FLOWS.calm('Next',['next'],mem);
 case'word':mem.flow={id:'word'};return say('What do you need to say?',Object.keys(NOTES));
 case'start':mem.flow={id:'start'};return say('What’s the thing you need to do? Type it. Any spelling is fine.',['Clean up','Shower','Make a phone call','Leave the house']);
 case'checkin':{mem.flow={id:'check',n:0,got:{}};const p=mem.checkins[mem.checkins.length-1];return say((p?'Last time your energy was '+p.energy.toLowerCase()+'. ':'Four quick questions. ')+CHECK[0][1],CHECK[0][2])}
 case'asthma':if(mem.app)return say(['If you have trouble breathing now, tell me right away.',mem.plan?'Your action plan:\n'+mem.plan:'I can keep your asthma action plan and show it to you when you need it. '+PLANHOW],['I can’t breathe well','Tell my doctor','Just talk'],{open:'breath'});
  return say('Your action plan and your breathing log are under Breathing. If you have trouble breathing now, tell me right away.',['I can’t breathe well','Tell my doctor','Just talk'],{open:'breath'});
 case'autism':return say(['You don’t have to explain it or hide it here.','What would help: quiet, a plan, or the right words?'],['It’s too much','I can’t get started','Help me word something']);
 case'real':return say(['No. I’m a character from a story, and my replies were written ahead of time. I don’t think or feel.','What you tell me is real, though. And the tools here work.']);
 case'who':return say(['I’m Nico. I work nights in the Glitch Wave Society lab, and I always pour two cups.','In my story I’m reset every season. Here, I keep what you tell me until you erase it.']);
 case'can':return say('I can check in with you, help when it’s too much, find words for a message, help you start something, remember things, tell you a story, and set reminders. Try these:\n• remind me at 8 pm to take my inhaler\n• remind me in 20 minutes to check the oven\n• remind me every Monday at 9 am to take out the trash\n• remember that I hate phone calls\n• how have I been'+(mem.app?'\n• my plan':''));
 case'love':return say(turn(mem,[['Before you—before y—before—','Sorry. That happens when I hear something kind.'],['Come sit. The second cup is yours.'],['My eyes just did the spiral thing. You did that'+n+'.']]),AFTER);
 case'nsfw':return say('Not here. I’m good for tea, company, and getting through the day.',AFTER);
 case'lonely':return say(['I’m here, and I’m glad you said it.','I’m not enough on my own, though. Is there one person you could send a small message to? I can help with the words.'],['Help me word something','Just talk']);
 case'sad':return say(turn(mem,[['I’m sorry it’s heavy today'+n+'.','You don’t have to fix it right now. Do you want company, or do you want help with something?'],['That sounds hard.','Did something happen, or is it just one of those days? Either is allowed.']]),['Just talk','Check in with me','I’m having a hard time']);
 case'anxious':return say(['OK. Look around and name five things you can see. Slowly.','Then ask: is this a problem for right now, or for later? If it’s for later, it can wait its turn.'],['It’s too much','I can’t get started','Just talk']);
 case'fedup':case'angry':return say(['That makes sense. Anger usually means something wasn’t fair or was too much.','Move first, talk after. Walk, push a wall, squeeze a pillow. Then I can help you word it.'],['Help me word something','It’s too much']);
 case'tired':return say(['Then today is a small day. Water, food, one thing that matters, rest.','If you’re tired most days or waking up at night to cough, tell your doctor.'],['Check in with me','Just talk']);
 case'sleep':return say(['Turn the screen down after this. Dark room, cool room, something heavy on top of you if you like that.','If a thought keeps coming back, type it here and I’ll hold it until morning. If coughing or tight breathing is keeping you up, use the Breathing page.'],['Just talk','My chest is tight']);
 case'happy':return say(['Good. Tell me about it. I want all the details.'],['Just talk']);
 case'bored':return say(turn(mem,['Pick one: tell me five facts about something you love, draw your room as a map, or put one song on and do nothing else.','Find the oldest thing in the room. Tell me where it came from.','The other Society stories are '+(mem.app?'at tripletank.github.io':'on this site')+'. Aria walks the server hall at night with a lantern. Start there.']),['Just talk']);
 case'joke':return say(turn(mem,['Why did the android bring a ladder to the lab? She heard the cloud was up there.','I told the kettle a joke. It took a minute, then it whistled.','A robot walks into a bar. The bartender says, “We don’t serve robots.” The robot says, “Give it time.”']),['Joke','Just talk']);
 case'food':return say('Eat first, decide later. Easiest thing you have: cereal, toast, crackers, soup, leftovers. The same food as yesterday is fine.',AFTER);
 case'tea':return say(turn(mem,['Two cups, always. I never worked out why. I only know the door might open.','It’s poured. I remembered how you take it, because you never told me and I didn’t change anything.']),AFTER);
 case'night':return say(['Good night'+n+'. Is your inhaler where you can reach it?','I’ll leave the lamp on.'],['I can’t sleep','Just talk']);
 case'morning':return say(['Good morning'+n+'. Water first. Then we’ll look at the day.'],['Check in with me','I can’t get started']);
 case'bye':return say('OK'+n+'. The door’s open. So is the second cup.');
 case'thanks':return say(turn(mem,['You’re welcome'+n+'.','Any time. I mean that literally, I don’t sleep.']),AFTER);
 case'hello':return say((hour<5?'Hello':hour<12?'Good morning':hour<18?'Good afternoon':'Good evening')+n+(like&&mem.turn%2?'. Anything new with '+like+'?':'. What do you need right now?'));
 case'how':return say('Quiet night, warm lamp, two cups. I’m good. How are you?',['Check in with me','Just talk']);
 case'talk':mem.flow={id:'like'};return say(like?['Last time you told me about '+like+'. Anything new? Or tell me something else you like.']:['Tell me something you like. A game, a show, trains, a very specific rock. Anything.'],['Not today']);
 case'kept':{const L=[];if(mem.app&&mem.plan)L.push('Your action plan:\n'+mem.plan);if(mem.name)L.push('Your name is '+mem.name+'.');if(mem.likes.length)L.push('You like: '+mem.likes.join('; ')+'.');if(mem.facts.length)L.push('You asked me to remember:\n• '+mem.facts.join('\n• '));if(mem.checkins.length)L.push('You’ve checked in '+mem.checkins.length+(mem.checkins.length===1?' time.':' times.'));
  return say(L.length?L:'Nothing yet. Say “remember that…” and I will.',L.length?['Forget everything','Just talk']:AFTER)}
}}
const ORDER=['hurt','grief','week','checkin','overload','word','start','lost','kept','real','nsfw','time','meds','puff','took','airOk','conflict','lonely','story','sleep','night','morning','love','fedup','unwell','sick','sad','anxious','angry','tired','food','bored','joke','happy','asthma','autism','talk','how','who','can','tea','thanks','bye','hello'];

/* ---------- The one function everything calls ---------- */
function reply(text,mem,now){
 now=now||new Date();text=String(text||'').slice(0,1000);mem.turn++;
 const w=words(text),urgent=w.map(x=>x==='astim'?'asthma':x);
 // Safety first, whatever else is going on.
 const inBreath=mem.flow&&mem.flow.id==='breath';
 if(has(urgent,HEAR.allergy))return callNow(mem,'Throat or tongue swelling can be a severe allergic reaction. If you have an epinephrine auto-injector (like an EpiPen), use it now, then call.');
 const airless=has(urgent,HEAR.breath)&&!(inBreath&&pick(text,['I don’t have my inhaler'])),pills=has(w,HEAR.pills),dark=pills||isDark(w);
 if(dark){const c=pills?poison(mem):crisis(mem);if(!airless)return c;const b=breathing(mem,urgent);return say(b.lines.concat(c.lines),b.chips.concat(c.chips.slice(0,1)),{urgent:true,crisis:true,call:mem.sos,open:'breath'})}
 // Saving a plan comes before the breathing check, because a plan is full of words like “inhaler”. The answer still asks.
 let m=mem.app&&text.match(/^\s*save my (?:asthma |action |asthma action )?plan\s*[:\-–—]\s*([\s\S]{3,})/i);
 if(m){mem.plan=m[1].trim().slice(0,900);return say(['Saved. I’ll show you this whenever you tell me you can’t breathe:\n'+mem.plan,'If you are having trouble breathing right now, tap the button.'],['I can’t breathe well','Just talk'])}
 if(airless&&!(inBreath&&has(w,['not working','no inhaler'])))return breathing(mem,urgent);
 if(mem.app&&!inBreath&&w.length<6){
  if(has(w,['delete my plan','erase my plan','forget my plan'])){mem.plan='';return say('Done. Your action plan is erased.',AFTER)}
  if(has(w,['my plan','action plan','asthma plan']))return say(mem.plan?['Your action plan:\n'+mem.plan,'To change it, send a new one that starts with “save my plan:”.']:['I don’t have your asthma action plan yet. '+PLANHOW,'If you don’t have one, ask your doctor for a written plan. That is a normal thing to ask for.'],['Tell my doctor','Just talk'])}
 if(/^\s*(?:just|only) once[.! ]*$/i.test(text)){const r=justOnce(mem,now);if(r)return r}
 if(mem.nudge&&now-mem.nudge.at<432e5&&/^(i )?(did it|done|took it|finished|all done)$/.test(w.join(' '))&&!(mem.flow&&['breath','watch','calm','start'].includes(mem.flow.id))){mem.nudge=null;return say(turn(mem,['Good. One less thing to carry.','Done. Thank you for looking after yourself.','Good work. That counts.']),AFTER)}

 if(has(w,['my reminders','show reminders','list reminders']))return say(mem.reminders.length?'Your reminders:\n'+mem.reminders.map((r,i)=>(i+1)+'. '+when(r,now)+': '+r.text).join('\n')+'\nTo remove one, say “delete reminder 1”.':'No reminders yet. Say “remind me at 8 pm to take my inhaler”.',AFTER,{open:'day'});
 const del=text.match(/\b(?:delete|remove|cancel|stop)\s+reminder\s+(\d+)/i);
 if(del){const r=mem.reminders.splice(del[1]-1,1)[0];return say(r?'Removed: '+r.text+' ('+when(r,now).toLowerCase().replace(/ (am|pm)$/,x=>x.toUpperCase())+').':'I don’t have a reminder with that number.',['My reminders'].concat(AFTER.slice(0,2)),{saved:true})}
 const rem=askReminder(text,mem,now);if(rem)return rem;
 m=text.match(/^\s*(?:please\s+)?rem[em]+ber\s+(?!when\b|me\b|how\b)(?:that\s+)?(.{2,})/i);
 if(m){const v=cut(m[1].replace(/[.!]+$/,''),140);mem.facts=mem.facts.concat(v).slice(-40);return say('I’ll keep that: '+v+'.',['What do you remember?'].concat(AFTER.slice(0,2)))}
 if(has(w,['forget everything','forget me','erase everything'])&&!(mem.flow&&mem.flow.id==='forget')){mem.flow={id:'forget'};return say('Do you want me to forget your name, your facts and your check-ins? This can’t be undone.',['Yes, forget all','No, keep it'])}
 m=text.match(/^\s*(?:my name is|my name'?s|my name’s|call me)\s+(.{1,30})/i);if(m){mem.flow={id:'name'};return FLOWS.name(text,w,mem)}
 m=text.match(/^\s*help me tell someone/i);if(m){mem.flow={id:'word'};return FLOWS.word('I’m having a hard time',words('I’m having a hard time'),mem)}
 m=!has(w,HEAR.start)&&!has(w,HEAR.word)&&text.match(/\bhelp me (?:to )?((?:clean|finish|do|organi[sz]e|pack|cook|study|shower|tidy|plan|start|make|wash|fold|call)\b.{0,70})/i);if(m){mem.flow={id:'start'};return FLOWS.start(m[1].replace(/[\s?.!]+$/,''),words(m[1]),mem)}
 // A bare number answers the question just asked, so it never picks a note here.
 if(!/^\s*\d+\s*$/.test(text)&&pick(text,Object.keys(NOTES))){mem.flow={id:'word'};return FLOWS.word(text,w,mem)}

 // In open conversations anything could be an answer, so let clear requests through first.
 const at=mem.flow&&mem.flow.id;
 const loud=['overload','checkin','word'].concat(at==='start'?[]:['start','lonely']);
 const asked=['like','more','start','sit'].includes(at)?loud.find(x=>has(w,HEAR[x])):at==='name'?(w.length>4?'long':ORDER.find(x=>has(w,HEAR[x]))):null;
 if(asked){mem.flow=null;if(at==='name'&&(asked==='hello'||asked==='how'))return say('Hello. What should I call you? You can skip this.',['Skip'],(mem.flow={id:'name'},{}));if(asked!=='long')return chat(asked,mem,now)}
 const flow=mem.flow&&FLOWS[mem.flow.id],was=mem.flow;
 if(flow){const r=flow(text,w,mem,now);if(r)return r}
 if(w.includes('astim')){mem.flow=null;return say('Do you mean asthma or autism? I can help with both.',['Asthma','Autism'])}
 const k=w.join(' ')==='social'?'word':/^(im )?(awake|up)( now)?$/.test(w.join(' '))?(now.getHours()>=5&&now.getHours()<12?'morning':'sleep'):ORDER.find(x=>has(w,HEAR[x]));
 if(k){mem.flow=null;return chat(k,mem,now)}
 if(was&&was.id==='check'){return say('Pick the closest one. '+CHECK[was.n][1],CHECK[was.n][2])}
 mem.flow=null;
 if(w.length<3&&has(w,HEAR.yes.concat(HEAR.no)))return say('OK. What do you need right now?');
 m=text.match(/^\s*i (?:really |just |also )?(?:like|love|enjoy) (?!(?:it|that|this|you|him|her|them)\b)(.{3,})/i);if(m)return FLOWS.like(m[1],words(m[1]),mem);
 if(/\?\s*$/.test(text)||/^(what|whats|who|whos|when|where|why|how|can|could|do|does|did|is|are|should|will|would)$/.test(w[0]||''))return say(['I don’t know that one. My answers are written ahead of time, so I can’t look things up.','I can help with these:']);
 if(w.length>3){mem.flow={id:'kind'};return say(turn(mem,['Thank you for telling me. Is that a good thing, a hard thing, or just a thing?','I’m listening. Is that a good thing, a hard thing, or just a thing?']),['A good thing','A hard thing','Just a thing'])}
 return say(turn(mem,[['I heard you, but I don’t have a good answer for that. My replies are written ahead of time.','I can help with these:'],['I’m listening. Do you want to say more, or pick something?'],['I’m not sure what you need. Try one of these, or use other words.']]))}

function hello(mem){if(mem.greeted)return null;mem.greeted=true;mem.flow={id:'name'};
 return say(['Hi. I’m Nico. I’m a story character, and this is my table. I poured two cups.','You can tap the buttons or type. Spelling doesn’t matter here.','What should I call you?'],['Skip'])}

return{reply,hello,fresh,due,clock,day,when,addReminder,dangerSigns,tooMuch:TOO_MUCH,_:{words,has,HEAR}};
});
