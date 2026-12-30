// Nico on Telegram. Uses the same brain as the web page: ../second-cup/nico.js
// Needs Node 18 or newer and nothing else. Setup steps are in README.md.
const fs=require('fs'),path=require('path'),Nico=require('../second-cup/nico.js');
const HOST=process.env.TELEGRAM_API||'https://api.telegram.org';
const TOKENS=process.env.NICO_TOKEN_FILE||path.join(__dirname,'token.txt');let token=process.env.TELEGRAM_BOT_TOKEN||'';
const FILE=process.env.NICO_DATA||path.join(__dirname,'data.json'),PAGE='https://tripletank.github.io/second-cup/#';
if(typeof fetch!=='function'){console.error('Your Node.js is too old. Install the newest one from https://nodejs.org');process.exit(1)}
// Slow or IPv6-less connections: give each address longer than Node's default quarter second.
require('net').setDefaultAutoSelectFamilyAttemptTimeout?.(3000);

let data={owner:null,chats:{}};
if(fs.existsSync(FILE))data=JSON.parse(fs.readFileSync(FILE,'utf8')); // a damaged file stops the bot instead of being overwritten
// Not being able to save must never stop her from answering.
let warned=false;
function save(){const text=JSON.stringify(data);
 try{fs.writeFileSync(FILE+'.new',text,{mode:0o600});fs.renameSync(FILE+'.new',FILE);warned=false}
 catch(e){try{fs.writeFileSync(FILE,text,{mode:0o600});warned=false}
  catch(e2){if(!warned)console.error('Can’t save to '+FILE+' ('+(e2.code||e2.message)+'). She still answers, but forgets when this window closes.');warned=true}}}
const wait=s=>new Promise(r=>setTimeout(r,s*1000));
const why=e=>e.message+(e.cause&&(e.cause.code||e.cause.message)?' ('+(e.cause.code||e.cause.message)+')':'');

async function call(method,body,seconds=20){
 const r=await fetch(HOST+'/bot'+token+'/'+method,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(seconds*1000)});
 const j=await r.json();if(j.ok)return j.result;
 throw Object.assign(new Error(j.description||'Telegram error '+r.status),{code:j.error_code||r.status,after:j.parameters&&j.parameters.retry_after})}
async function send(id,text,chips){
 const parts=String(text).match(/[\s\S]{1,4000}/g)||[];
 for(let i=0;i<parts.length;i++){const body={chat_id:id,text:parts[i]};
  if(chips&&i===parts.length-1){const rows=[];for(let n=0;n<chips.length;n+=2)rows.push(chips.slice(n,n+2).map(text=>({text})));body.reply_markup={keyboard:rows,resize_keyboard:true}}
  // Try again if the connection drops or Telegram is busy. Other refusals won't change, so report them.
  for(let n=1;;n++){try{await call('sendMessage',body);break}catch(e){if(n>=6||(e.code&&e.code<500&&!e.after))throw e;await wait(e.after||n)}}}}
async function say(id,r){ // messages to copy go out alone, so they are easy to copy or forward
 const out=[];let text=[];
 for(const l of r.lines)if(l.copy){if(text.length)out.push(text.join('\n\n'));text=[];out.push(l.copy)}else text.push(l);
 if(r.open==='breath'||r.open==='calm')text.push((r.open==='breath'?'Breathing page: ':'Calm page: ')+PAGE+r.open);
 if(text.length)out.push(text.join('\n\n'));
 for(let i=0;i<out.length;i++)await send(id,out[i],i===out.length-1?r.chips:null)}

// The menu button next to the message box: [command, what the menu says, what it means to Nico]
const MENU=[['checkin','Four quick questions','check in with me'],['calm','It’s too much right now','it’s too much'],['breathe','I can’t breathe well','i can’t breathe well'],['words','Help me word a message','help me word something'],['stuck','I can’t get started','i can’t get started'],
 ['remind','Set a reminder','set a reminder'],['reminders','See my reminders','my reminders'],['week','How my week has been','how have i been'],['plan','My asthma action plan','my plan'],['memory','What Nico remembers','what do you remember'],['story','Tell me a short story','tell me a story'],['help','What Nico can do','help']];
const COMMANDS=new Map([['/start','hello'],...MENU.map(([c,,means])=>['/'+c,means])]);

async function handle(m){
 if(!m||!m.chat||m.chat.type!=='private')return;
 const id=m.chat.id;
 // The first person to write owns the bot. Everyone else is turned away, unless NICO_OPEN=1.
 if(data.owner===null)data.owner=id;
 if(id!==data.owner&&process.env.NICO_OPEN!=='1')return send(id,'This is someone’s private bot. If you are in trouble, call your local emergency number.');
 const mem=data.chats[id]=data.chats[id]||Nico.fresh();if(process.env.NICO_EMERGENCY)mem.sos=process.env.NICO_EMERGENCY;
 if(typeof m.text!=='string'){save();return send(id,'I can only read words right now. Can you type it?')}
 mem.app='telegram';call('sendChatAction',{chat_id:id,action:'typing'}).catch(()=>{}); // the “typing…” dots; fine if they fail
 const text=COMMANDS.get(m.text.trim().toLowerCase().split(/[\s@]/)[0])||m.text;
 const r=(m.text.startsWith('/start')&&Nico.hello(mem))||Nico.reply(text,mem);
 mem.greeted=true;save();await say(id,r)}

async function remind(){for(const[id,mem]of Object.entries(data.chats)){if(+id!==data.owner&&process.env.NICO_OPEN!=='1')continue;
 const missed=[],back=(r,e)=>{if(r.date){if(!mem.reminders.includes(r))mem.reminders.push(r)}else r.last='';console.error('Reminder not sent, will retry:',why(e))};
 // Emergency buttons stay on screen: a reminder never replaces them.
 const busy=mem.flow&&['breath','watch','dark'].includes(mem.flow.id);
 for(const r of Nico.due(mem,new Date(),30,missed)){
  const chips=/\bcheck ?in\b/i.test(r.text)?['Check in with me','Remind me in 10 minutes']:['I did it','Remind me in 10 minutes'];
  try{await send(id,'It’s '+Nico.clock(r.time)+'. '+r.text.charAt(0).toUpperCase()+r.text.slice(1)+'.',busy?null:chips);mem.nudge={what:r.text,at:Date.now()}}catch(e){back(r,e)}save()}
 if(missed.length){try{await send(id,'I was asleep, so I missed '+(missed.length===1?'this reminder':'these reminders')+':\n'+missed.map(r=>'• '+Nico.when(r)+': '+r.text).join('\n')+'\nIf it’s medicine, check that you haven’t already taken it.')}catch(e){missed.forEach(r=>back(r,e))}save()}}}

// The token comes from TELEGRAM_BOT_TOKEN, or from token.txt, or is asked for once and then kept in token.txt.
function ask(){return new Promise(done=>{const rl=require('readline').createInterface({input:process.stdin,output:process.stdout});let got=false;
 rl.on('close',()=>{if(!got){console.error('\nNo token. See README.md.');process.exit(1)}});
 rl.question('\nPaste the token from BotFather here, then press Enter.\n(To paste, right-click in this window.)\n\n> ',a=>{got=true;rl.close();done((a.match(/\d+:[\w-]+/)||[''])[0])})})}
async function signIn(){
 const fixed=!!token;if(!fixed&&fs.existsSync(TOKENS))token=fs.readFileSync(TOKENS,'utf8').trim();
 for(;;){
  if(!token){token=await ask();if(!token){console.log('That doesn’t look like a token. It has numbers, then a colon, then a long mix of letters.');continue}}
  try{const me=await call('getMe',{});if(!fixed)try{fs.writeFileSync(TOKENS,token,{mode:0o600})}catch(e){console.error('Can’t save the token here, so she will ask for it again next time.')}return me}
  catch(e){if(e.code===401||e.code===404){console.error('Telegram did not accept the token. Copy it again from BotFather.');if(fixed)process.exit(1);token=''}
   else{console.error('Can’t reach Telegram yet, trying again:',why(e));await wait(e.after||5)}}}}

(async()=>{
 const me=await signIn();
 let offset=0,busy=false,awake=false,answered=false;
 setInterval(async()=>{if(busy)return;busy=true;try{await remind()}catch(e){console.error('Reminder problem:',e.message)}busy=false},(+process.env.NICO_TICK||15)*1000);
 for(;;){let updates;
  try{updates=await call('getUpdates',{offset,timeout:awake?50:0,allowed_updates:['message']},65)}
  catch(e){if(e.code===401||e.code===404){console.error('Telegram did not accept the token. Copy it again from BotFather.');process.exit(1)}
   if(e.code===409)console.error('Another copy of this bot is already running. Close it.');else console.error('Connection problem, trying again:',why(e));await wait(e.after||5);continue}
  if(!awake){awake=true;call('setMyCommands',{commands:MENU.map(([command,description])=>({command,description}))}).catch(e=>console.error('The menu button could not be set:',why(e)));console.log('\nNico is awake. Open https://t.me/'+me.username+' and press Start.\nLeave this window open. Closing it puts her to sleep.')}
  for(const u of updates){offset=u.update_id+1;try{await handle(u.message);if(!answered){answered=true;console.log('It works: she answered a message.')}}catch(e){console.error('Could not answer a message:',why(e))}}}
})();
