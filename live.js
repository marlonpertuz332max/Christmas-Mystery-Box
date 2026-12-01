const formStyle=document.createElement('style');
formStyle.textContent='label{display:block;margin:16px auto 4px}input,select{font:inherit;width:min(100%,320px);padding:10px;border-radius:5px;border:1px solid #a99565;background:#fff7e7;color:#18392e} .rank{max-width:500px;margin:18px auto;text-align:left}.rank li{padding:5px;border-bottom:1px solid #607069}.revealed{animation:unfold .65s ease-out}@keyframes unfold{from{transform:perspective(700px) rotateY(90deg)}to{transform:none}}.mascot.sm{height:clamp(90px,15vh,130px)}.face{max-width:560px;margin:10px auto}';
document.head.append(formStyle);
let api,db,uid,code,state,stopLive,tick,offset=0,busy=false;
const el=(tag,value,parent=app)=>{const node=document.createElement(tag);node.textContent=value;parent.append(node);return node};
function action(label,fn,secondary=false){button(label,async()=>{if(busy)return;busy=true;try{await fn()}catch(e){alert(e.message)}finally{busy=false}},secondary)}
function menu(){app.innerHTML=pic('elf-guide','sm')+'<small>Christmas Mystery Box</small><h2>Classroom live</h2>';action('Create room · teacher',createRoom);action('Join room · student',joinForm,true);action('Back',landing,true)}
function landing(){home();button('Classroom live',menu,true)}
async function connect(){
 if(uid)return;
 if(!window.firebaseConfig?.databaseURL)throw Error('Live play needs Firebase setup. The organizer must add the web app settings to firebase-config.js and install database.rules.json.');
 const base='https://www.gstatic.com/firebasejs/10.14.1/';
 const [core,authLib,database]=await Promise.all(['app','auth','database'].map(x=>import(base+'firebase-'+x+'.js')));
 api=database;const service=core.getApps()[0]||core.initializeApp(window.firebaseConfig);db=api.getDatabase(service);
 const auth=authLib.getAuth(service);await auth.authStateReady();uid=(auth.currentUser||(await authLib.signInAnonymously(auth)).user).uid;
 api.onValue(api.ref(db,'.info/serverTimeOffset'),s=>offset=s.val()||0);
}
const pathRef=(tail='')=>api.ref(db,'rooms/'+code+tail);
async function createRoom(){await connect();const bytes=crypto.getRandomValues(new Uint8Array(6));code=Array.from(bytes,x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('');const order=words.map((_,i)=>i);for(let i=order.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 await api.set(pathRef(),{host:uid,game:{phase:'lobby',round:0,order}});watch()}
function field(label,id,tag='input'){const l=el('label',label);l.htmlFor=id;const f=document.createElement(tag);f.id=id;app.append(f);return f}
function joinForm(){app.innerHTML=pic('santa-think','sm')+'<small>Classroom live</small><h2>Take your seat</h2>';const c=field('Room code','code');c.maxLength=6;const n=field('Your name','name');n.maxLength=28;const t=field('Your team','team','select');for(const s of ['One','Two'])el('option',s,t);el('p','');action('Join room',async()=>{const name=n.value.trim();code=c.value.trim().toUpperCase();if(!/^[A-Z2-9]{6}$/.test(code)||!name)throw Error('Enter the six-character code and your name.');await connect();if(!(await api.get(pathRef('/host'))).exists())throw Error('Room not found. Check the code.');if(!(await api.get(pathRef('/players/'+uid))).exists())await api.set(pathRef('/players/'+uid),{name,team:t.value});watch()});action('Back',menu,true)}
function watch(){sessionStorage.setItem('christmasRoom',code);stopLive?.();stopLive=api.onValue(pathRef(),s=>{state=s.val();if(state)paint();else leave()},e=>{leave();alert(e.message)})}
function leave(){stopLive?.();clearInterval(tick);sessionStorage.removeItem('christmasRoom');landing()}
async function change(g,fn){await api.runTransaction(pathRef('/game'),v=>v&&v.phase===g.phase&&v.round===g.round?fn(v):undefined,{applyLocally:false})}
let lastShown='',prev={},lastSec=null;
function podium(players,points){const top=Object.entries(players).map(([id,p])=>({...p,pts:points[id]||0})).filter(p=>p.pts>0).sort((a,b)=>b.pts-a.pts||a.name.localeCompare(b.name)).slice(0,3);if(!top.length)return;el('h2','Podium');const row=document.createElement('div');row.className='podium';const med=['🥇','🥈','🥉'],hh=[130,95,70];for(const i of [1,0,2].filter(i=>top[i])){const p=top[i],c=document.createElement('div');c.className='pl '+p.team;el('div',med[i],c).className='med';el('strong',p.name,c);el('small',p.pts+(p.pts===1?' pt':' pts')+' · Team '+p.team,c);const bar=el('div',String(i+1),c);bar.className='bar';bar.style.height=hh[i]+'px';row.append(c)}app.append(row)}
function announce(p,you){const a=document.createElement('div');a.className='ann';const box=document.createElement('div');box.className=p.team;el('small',you?'It’s you!':'Answer aloud',box);el('strong',p.name,box);el('span','Team '+p.team,box);a.append(box);document.body.append(a);setTimeout(()=>a.remove(),2400)}
function cues(g,first,players){const k=g.phase+'|'+g.round;if(k!==prev.k){lastSec=null;if(g.phase==='open')sfx.start();if(g.phase==='reveal')g.winners?.[g.round]?sfx.ding():sfx.wrong();if(g.phase==='done')sfx.fanfare()}
 if(g.phase==='open'&&first&&first!==prev.first&&players[first]){sfx.buzz();announce(players[first],first===uid)}
 prev={k,first:g.phase==='open'?first:null}}
function mascot(name,cls){const key=name+'|'+cls;const animate=key!==lastShown;lastShown=key;app.insertAdjacentHTML('beforeend',pic(name,cls+(animate?' pop':'')));if(animate&&name==='santa-cheer')confetti()}
function paint(){let first=null;clearInterval(tick);app.replaceChildren();const {game:g,players={},buzz={}}=state,host=uid===state.host;
 const points={},teams={One:0,Two:0};for(const winner of Object.values(g.winners||{})){if(players[winner]){points[winner]=(points[winner]||0)+1;teams[players[winner].team]++}}
 app.insertAdjacentHTML('beforeend','<div class="roomcode"><small>Room code</small><strong>'+code+'</strong></div>'+teamsBar(teams.One,teams.Two,g.phase==='lobby'||g.phase==='done'?-1:g.round%2));
 if(g.phase==='lobby'){mascot('reindeer','');el('h2','Waiting for the class');el('p',host?'Share the game link and room code. Students choose Join room.':'Your teacher will start the game.');if(host&&Object.keys(players).length)action('Start first card',()=>next(g))}
 else if(g.phase==='done'){const tie=teams.One===teams.Two;mascot(tie?'gingerbread':'santa-cheer','sm');el('h2',tie?'The teams tied!':'Team '+(teams.One>teams.Two?'One':'Two')+' wins!');el('p','Merry Christmas, everyone!');podium(players,points)}
 else{
 const [answer,clue]=words[g.order[g.round]];
 if(g.phase==='reveal')mascot(g.winners?.[g.round]?'santa-cheer':'snowman-oops','sm');else mascot('santa-think','sm');
 const card=el('div','');card.className='face'+(g.phase==='reveal'?' revealed':'');el('small','Card '+(g.round+1)+' / '+words.length,card);el('p',g.phase==='reveal'?answer:clue,card);
 if(g.phase==='reveal'){if(host)action(g.round+1===words.length?'Final results':'Next card',()=>next(g))}
 else{const clock=el('p','');const remaining=()=>Math.max(0,Math.ceil((g.until-Date.now()-offset)/1000));const show=()=>{const r=remaining();clock.textContent=r?r+' seconds':'Time is up';if(r>0&&r<=5&&r!==lastSec){lastSec=r;sfx.tick()}};show();tick=setInterval(show,200);
 const turns=buzz[g.round]||{};const queue=Object.keys(turns).filter(id=>!g.passed?.[id]).sort((a,b)=>turns[a]-turns[b]||a.localeCompare(b));first=queue[0];
 if(first&&players[first]){const b=document.createElement('div');b.className='say '+players[first].team;el('small',first===uid?'It’s you! Answer aloud':'Answer aloud',b);el('strong',players[first].name+' · Team '+players[first].team,b);app.append(b)}
 if(!host&&!turns[uid]&&remaining()){action('I know it!',async()=>{vibrate(80);await api.set(pathRef('/buzz/'+g.round+'/'+uid),api.serverTimestamp())});app.lastElementChild.classList.add('buzz')}
 else if(!host&&turns[uid]&&first!==uid)el('p',queue.includes(uid)?'You buzzed in. Wait for your turn.':'Your turn passed.');
 if(host){if(first){action('Correct · +1',()=>change(g,v=>({...v,phase:'reveal',winners:{...v.winners,[v.round]:first}})));action('Try the next player',()=>change(g,v=>({...v,passed:{...v.passed,[first]:true}})),true)}action('Reveal without a point',()=>change(g,v=>({...v,phase:'reveal'})),true)}
 }}
 el('h2',g.phase==='lobby'?'Players':'Leaderboard');const list=el('ol','');list.className='rank';for(const [id,p] of Object.entries(players).sort(([a],[b])=>(points[b]||0)-(points[a]||0)))(el('li',p.name+' · Team '+p.team+' · '+(points[id]||0)+((points[id]||0)===1?' pt':' pts'),list).className=p.team);
 if(g.phase==='done')action('Leave room',leave,true);cues(g,first,players)}
function next(g){return change(g,v=>{const round=v.phase==='lobby'?0:v.round+1;return {...v,round,phase:round===words.length?'done':'open',until:Date.now()+offset+30000,passed:null}})}
landing();const previous=sessionStorage.getItem('christmasRoom');if(previous){code=previous;connect().then(watch).catch(()=>sessionStorage.removeItem('christmasRoom'))}
