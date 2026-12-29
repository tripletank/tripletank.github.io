// Nico's brain. Used by the web page (index.html) and by the Telegram bot (../bot/telegram.js).
// Every reply is written here by hand. Nothing is sent anywhere.
(function(root,make){if(typeof module==='object'&&module.exports)module.exports=make();else root.Nico=make()})(this,function(){
'use strict';

/* ---------- Understanding what was typed (spelling mistakes are fine) ---------- */
const FIX={__proto__:null,cannot:'cant',cnt:'cant',wanna:'want to',gonna:'going to',u:'you',ur:'your',r:'are',pls:'please',plz:'please',thx:'thanks',ty:'thanks',luv:'love',
 athsma:'asthma',asma:'asthma',azma:'asthma',astma:'asthma',asthama:'asthma',autsim:'autism',autisum:'autism',atism:'autism',kms:'kill myself'};
// Real words that sit one letter away from a word Nico listens for.
const REAL=new Set(['lovely','quite','tried','thing','things','sleet','breast','breaths']);
function words(text){return String(text).toLowerCase().replace(/[’'`]/g,'').replace(/\bcan not\b/g,'cant').replace(/\bmy self\b/g,'myself').replace(/[^\p{L}\p{N}:]+/gu,' ').trim().split(' ').filter(Boolean).flatMap(w=>(FIX[w]||w).split(' '))}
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
 crisis:['kill myself','killing myself','suicid*','want to die','wish i was dead','wish i were dead','better off dead','better off without me','end my life','end it all','take my life','hurt myself','hurting myself','harm myself','cut myself','cutting myself','self harm','dont want to live','dont want to be alive','dont want to be here anymore','no reason to live','overdose','unalive*'],
 overload:['overwhelmed','overload','overloaded','overstimulated','too much','too loud','too bright','meltdown','melting down','shutdown','shutting down','sensory','freaking out','panic*','cant cope','cant take it','cant take this','cant do this'],
 word:['help me word','word something','what do i say','what to say','how do i say','how to say','help me say','help me text','help me write','dont know what to say','social'],
 start:['cant start','cant get started','cant focus','procrastinat*','stuck','too many things','so much to do','unmotivated','executive'],
 checkin:['check in','checkin','check on me','how am i doing'],
 asthma:['asthma','inhaler'],
 autism:['autism','autistic','aspergers','asperger'],
 real:['are you real','are you human','are you ai','are you a bot','are you a robot','are you alive','are you conscious','are you a person'],
 who:['who are you','what are you','your name','about yourself','about you'],
 can:['what can you do','help','menu','options','commands'],
 love:['love you','marry me','be my girlfriend','my girlfriend','date me','kiss','kiss me','cuddle','hug','miss you','missed you','you are beautiful','youre beautiful','youre cute','you are cute','youre pretty'],
 nsfw:['sex','sexy','sexting','nude','nudes','naked','horny','porn'],
 lonely:['lonely','alone','no friends','nobody likes me','no one likes me','nobody cares','no one cares'],
 sad:['sad','depressed','crying','cried','upset','hopeless','down today','feel bad','feel awful','feel terrible','bad day','hate myself','worthless','im safe'],
 anxious:['anxious','anxiety','nervous','worried','worry','scared','afraid','stressed','stress'],
 angry:['angry','mad','furious','pissed','annoyed','frustrated'],
 tired:['tired','exhausted','burnt out','burned out','burnout','no energy','drained','sleepy'],
 sleep:['cant sleep','insomnia','wont sleep','awake'],
 happy:['happy','good news','great day','good day','excited','proud','i did it','feel good','feeling good','feel great'],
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
 talk:['just talk','talk to me','lets talk','chat','keep me company'],
 kept:['what do you remember','what do you know about me','do you remember me'],
 yes:['yes','yeah','yep','yup','ok','okay','sure'],no:['no','nope','nah'],
};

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
function crisis(mem){mem.flow=null;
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
  if(c==='Bad')return breathing(mem);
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

 ampm(t,w,mem,now){const f=mem.flow;mem.flow=null;const pm=has(w,['evening','pm','night','afternoon']),am=has(w,['morning','am']);if(!pm&&!am)return null;
  return addReminder(mem,pad(f.h%12+(pm?12:0))+':'+pad(f.m),f.what,now)},

 forget(t,w,mem){mem.flow=null;if(!has(w,['yes','forget all','forget everything']))return say('OK. I’m keeping it all.');
  mem.name='';mem.facts=[];mem.likes=[];mem.checkins=[];
  return say(['Done. Your name, your facts and your check-ins are gone. Your reminders are still set.','If you come back, tell me about tonight. I’d like to hear it.'])},

};

/* ---------- Reminders ---------- */
function addReminder(mem,time,what,now){
 what=cut(what,80);if(mem.reminders.length>=30)return say('That’s 30 reminders. Delete one first.');
 mem.reminders.push({time,text:what,last:time<=pad(now.getHours())+':'+pad(now.getMinutes())?day(now):''});
 mem.reminders.sort((a,b)=>a.time<b.time?-1:1);
 return say('OK. Every day at '+clock(time)+': '+what+'.',['My reminders'].concat(AFTER.slice(0,2)),{open:'day',saved:true})}
function askReminder(text,mem,now){
 const s=text.replace(/\s+/g,' ').trim();if(!/^(please |can you |nico,? )*(remind|reminder)\b/i.test(s))return null;
 const m=s.match(/\b(?:at |@ ?)?(\d{1,2})(?::(\d{2}))?\s*(a\.?m\b\.?|p\.?m\b\.?)/i)||s.match(/\b(?:at |@ ?)(\d{1,2})(?::(\d{2}))?\b/i)||s.match(/\b(\d{1,2}):(\d{2})\b/);
 let what=(m?s.replace(m[0],' '):s).replace(/^(please |can you |nico,? )*(remind(er)?)( me)?\b/i,'').replace(/\b(every ?day|daily)\b/i,'').replace(/\s+/g,' ').replace(/^\s*(to|that|about|for)\s+/i,'').replace(/[\s.,!?]+$/,'').trim();
 if(!m||!what)return say('Tell me what and when, like this: remind me at 8:00 pm to take my inhaler.');
 let h=+m[1];const min=+(m[2]||0),ap=(m[3]||'')[0];
 if(h>23||min>59||(ap&&(h>12||h<1)))return say('I didn’t understand that time. Try it like this: 8:00 pm.');
 if(ap)h=h%12+(ap.toLowerCase()==='p'?12:0);
 else if(h>=1&&h<=12){mem.flow={id:'ampm',h,m:min,what};return say('Is that '+h+':'+pad(min)+' in the morning or in the evening?',['Morning','Evening'])}
 return addReminder(mem,pad(h)+':'+pad(min),what,now)}
// Reminders whose time has come today and that haven’t been shown yet. Marks them as shown.
function due(mem,now,lateMinutes){
 const t=now.getHours()*60+now.getMinutes(),d=day(now);
 return mem.reminders.filter(r=>{const[h,m]=r.time.split(':').map(Number),late=t-(h*60+m);if(r.last===d||late<0)return false;r.last=d;return late<=lateMinutes})}

/* ---------- Ordinary talk ---------- */
function chat(k,mem){const n=mem.name?', '+mem.name:'',like=mem.likes[mem.likes.length-1];switch(k){
 case'overload':mem.flow={id:'calm',n:0};return FLOWS.calm('Next',['next'],mem);
 case'word':mem.flow={id:'word'};return say('What do you need to say?',Object.keys(NOTES));
 case'start':mem.flow={id:'start'};return say('What’s the thing you need to do? Type it. Any spelling is fine.',['Clean up','Shower','Make a phone call','Leave the house']);
 case'checkin':{mem.flow={id:'check',n:0,got:{}};const p=mem.checkins[mem.checkins.length-1];return say((p?'Last time your energy was '+p.energy.toLowerCase()+'. ':'Four quick questions. ')+CHECK[0][1],CHECK[0][2])}
 case'asthma':return say('Your action plan and your breathing log are under Breathing. If you have trouble breathing now, tell me right away.',['I can’t breathe well','Tell my doctor','Just talk'],{open:'breath'});
 case'autism':return say(['You don’t have to explain it or hide it here.','What would help: quiet, a plan, or the right words?'],['It’s too much','I can’t get started','Help me word something']);
 case'real':return say(['No. I’m a character from a story, and my replies were written ahead of time. I don’t think or feel.','What you tell me is real, though. And the tools here work.']);
 case'who':return say(['I’m Nico. I work nights in the Glitch Wave Society lab, and I always pour two cups.','In my story I’m reset every season. Here, I keep what you tell me until you erase it.']);
 case'can':return say('I can check in with you, help when it’s too much, find words for a message, help you start something, remember things, and set reminders. Try “remind me at 8 pm to take my inhaler” or “remember that I hate phone calls”.');
 case'love':return say(turn(mem,[['Before you—before y—before—','Sorry. That happens when I hear something kind.'],['Come sit. The second cup is yours.'],['My eyes just did the spiral thing. You did that'+n+'.']]),AFTER);
 case'nsfw':return say('Not here. I’m good for tea, company, and getting through the day.',AFTER);
 case'lonely':return say(['I’m here, and I’m glad you said it.','I’m not enough on my own, though. Is there one person you could send a small message to? I can help with the words.'],['Help me word something','Just talk']);
 case'sad':return say(turn(mem,[['I’m sorry it’s heavy today'+n+'.','You don’t have to fix it right now. Do you want company, or do you want help with something?'],['That sounds hard.','Did something happen, or is it just one of those days? Either is allowed.']]),['Just talk','Check in with me','I’m having a hard time']);
 case'anxious':return say(['OK. Look around and name five things you can see. Slowly.','Then ask: is this a problem for right now, or for later? If it’s for later, it can wait its turn.'],['It’s too much','I can’t get started','Just talk']);
 case'angry':return say(['That makes sense. Anger usually means something wasn’t fair or was too much.','Move first, talk after. Walk, push a wall, squeeze a pillow. Then I can help you word it.'],['Help me word something','It’s too much']);
 case'tired':return say(['Then today is a small day. Water, food, one thing that matters, rest.','If you’re tired most days or waking up at night to cough, tell your doctor.'],['Check in with me','Just talk']);
 case'sleep':return say(['Turn the screen down after this. Dark room, cool room, something heavy on top of you if you like that.','If a thought keeps coming back, type it here and I’ll hold it until morning. If coughing or tight breathing is keeping you up, use the Breathing page.'],['Just talk','My chest is tight']);
 case'happy':return say(['Good. Tell me about it. I want all the details.'],['Just talk']);
 case'bored':return say(turn(mem,['Pick one: tell me five facts about something you love, draw your room as a map, or put one song on and do nothing else.','Find the oldest thing in the room. Tell me where it came from.','The other Society stories are on this site. Aria walks the server hall at night with a lantern. Start there.']),['Just talk']);
 case'joke':return say(turn(mem,['Why did the android bring a ladder to the lab? She heard the cloud was up there.','I told the kettle a joke. It took a minute, then it whistled.','A robot walks into a bar. The bartender says, “We don’t serve robots.” The robot says, “Give it time.”']),['Joke','Just talk']);
 case'food':return say('Eat first, decide later. Easiest thing you have: cereal, toast, crackers, soup, leftovers. The same food as yesterday is fine.',AFTER);
 case'tea':return say(turn(mem,['Two cups, always. I never worked out why. I only know the door might open.','It’s poured. I remembered how you take it, because you never told me and I didn’t change anything.']),AFTER);
 case'night':return say(['Good night'+n+'. Is your inhaler where you can reach it?','I’ll leave the lamp on.'],['I can’t sleep','Just talk']);
 case'morning':return say(['Good morning'+n+'. Water first. Then we’ll look at the day.'],['Check in with me','I can’t get started']);
 case'bye':return say('OK'+n+'. The door’s open. So is the second cup.');
 case'thanks':return say(turn(mem,['You’re welcome'+n+'.','Any time. I mean that literally, I don’t sleep.']),AFTER);
 case'hello':return say(like&&mem.turn%2?['Hello'+n+'. Anything new with '+like+'?']:['Hello'+n+'. What do you need right now?']);
 case'how':return say('Quiet night, warm lamp, two cups. I’m good. How are you?',['Check in with me','Just talk']);
 case'talk':mem.flow={id:'like'};return say(like?['Last time you told me about '+like+'. Anything new? Or tell me something else you like.']:['Tell me something you like. A game, a show, trains, a very specific rock. Anything.'],['Not today']);
 case'kept':{const L=[];if(mem.name)L.push('Your name is '+mem.name+'.');if(mem.likes.length)L.push('You like: '+mem.likes.join('; ')+'.');if(mem.facts.length)L.push('You asked me to remember:\n• '+mem.facts.join('\n• '));if(mem.checkins.length)L.push('You’ve checked in '+mem.checkins.length+(mem.checkins.length===1?' time.':' times.'));
  return say(L.length?L:'Nothing yet. Say “remember that…” and I will.',L.length?['Forget everything','Just talk']:AFTER)}
}}
const ORDER=['checkin','overload','word','start','kept','real','nsfw','lonely','sleep','night','morning','love','sad','anxious','angry','tired','food','bored','joke','happy','asthma','autism','talk','how','who','can','tea','thanks','bye','hello'];

/* ---------- The one function everything calls ---------- */
function reply(text,mem,now){
 now=now||new Date();text=String(text||'').slice(0,1000);mem.turn++;
 const w=words(text),urgent=w.map(x=>x==='astim'?'asthma':x);
 // Safety first, whatever else is going on.
 const inBreath=mem.flow&&mem.flow.id==='breath';
 if(has(urgent,HEAR.allergy))return callNow(mem,'Throat or tongue swelling can be a severe allergic reaction. If you have an epinephrine auto-injector (like an EpiPen), use it now, then call.');
 const airless=has(urgent,HEAR.breath)&&!(inBreath&&pick(text,['I don’t have my inhaler'])),dark=has(w,HEAR.crisis);
 if(dark){const c=crisis(mem);if(!airless)return c;const b=breathing(mem,urgent);return say(b.lines.concat(c.lines),b.chips.concat(c.chips.slice(0,1)),{urgent:true,crisis:true,call:mem.sos,open:'breath'})}
 if(airless&&!(inBreath&&has(w,['not working','no inhaler'])))return breathing(mem,urgent);

 if(has(w,['my reminders','show reminders','list reminders']))return say(mem.reminders.length?'Every day:\n'+mem.reminders.map((r,i)=>(i+1)+'. '+clock(r.time)+' '+r.text).join('\n')+'\nTo remove one, say “delete reminder 1”.':'No reminders yet. Say “remind me at 8 pm to take my inhaler”.',AFTER,{open:'day'});
 const del=text.match(/\b(?:delete|remove|cancel|stop)\s+reminder\s+(\d+)/i);
 if(del){const r=mem.reminders.splice(del[1]-1,1)[0];return say(r?'Removed: '+clock(r.time)+' '+r.text+'.':'I don’t have a reminder with that number.',['My reminders'].concat(AFTER.slice(0,2)),{saved:true})}
 const rem=askReminder(text,mem,now);if(rem)return rem;
 let m=text.match(/^\s*(?:please\s+)?rem[em]+ber\s+(?:that\s+)?(.{2,})/i);
 if(m){const v=cut(m[1].replace(/[.!]+$/,''),140);mem.facts=mem.facts.concat(v).slice(-40);return say('I’ll keep that: '+v+'.',['What do you remember?'].concat(AFTER.slice(0,2)))}
 if(has(w,['forget everything','forget me','erase everything'])&&!(mem.flow&&mem.flow.id==='forget')){mem.flow={id:'forget'};return say('Do you want me to forget your name, your facts and your check-ins? This can’t be undone.',['Yes, forget all','No, keep it'])}
 m=text.match(/^\s*(?:my name is|my name'?s|my name’s|call me)\s+(.{1,30})/i);if(m){mem.flow={id:'name'};return FLOWS.name(text,w,mem)}
 m=text.match(/^\s*help me tell someone/i);if(m){mem.flow={id:'word'};return FLOWS.word('I’m having a hard time',words('I’m having a hard time'),mem)}
 if(pick(text,Object.keys(NOTES))){mem.flow={id:'word'};return FLOWS.word(text,w,mem)}

 // In open conversations anything could be an answer, so let clear requests through first.
 const at=mem.flow&&mem.flow.id;
 const loud=['overload','checkin','word'].concat(at==='start'?[]:['start','lonely']);
 const asked=['like','more','start'].includes(at)?loud.find(x=>has(w,HEAR[x])):at==='name'?(w.length>4?'long':ORDER.find(x=>has(w,HEAR[x]))):null;
 if(asked){mem.flow=null;if(at==='name'&&(asked==='hello'||asked==='how'))return say('Hello. What should I call you? You can skip this.',['Skip'],(mem.flow={id:'name'},{}));if(asked!=='long')return chat(asked,mem)}
 const flow=mem.flow&&FLOWS[mem.flow.id],was=mem.flow;
 if(flow){const r=flow(text,w,mem,now);if(r)return r}
 if(w.includes('astim')){mem.flow=null;return say('Do you mean asthma or autism? I can help with both.',['Asthma','Autism'])}
 const k=ORDER.find(x=>has(w,HEAR[x]));
 if(k){mem.flow=null;return chat(k,mem)}
 if(was&&was.id==='check'){return say('Pick the closest one. '+CHECK[was.n][1],CHECK[was.n][2])}
 mem.flow=null;
 if(w.length<3&&has(w,HEAR.yes.concat(HEAR.no)))return say('OK. What do you need right now?');
 return say(turn(mem,[['I heard you, but I don’t have a good answer for that. My replies are written ahead of time.','I can help with these:'],['I’m listening. Do you want to say more, or pick something?'],['I’m not sure what you need. Try one of these, or use other words.']]))}

function hello(mem){if(mem.greeted)return null;mem.greeted=true;mem.flow={id:'name'};
 return say(['Hi. I’m Nico. I’m a story character, and this is my table. I poured two cups.','You can tap the buttons or type. Spelling doesn’t matter here.','What should I call you?'],['Skip'])}

return{reply,hello,fresh,due,clock,day,addReminder,dangerSigns,tooMuch:TOO_MUCH,_:{words,has,HEAR}};
});
