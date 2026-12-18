import {S,SPHERES,save,uid,today,addDays,sph,addXp,earned,free,reserved,spent,sphereXp,level,levelFloor,ds} from './store.js';
import {phaseOf,PH} from './cycle.js';
const $=s=>document.querySelector(s),esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const TABS=[['home','🏡','Главная'],['plan','✅','План'],['timer','⏱','Фокус'],['shop','🛍','Награды'],['cal','📅','Календарь'],['more','📊','Ещё']];
let tab='home',planDay=today(),calMonth=today().slice(0,7);
const opts=(sel)=>SPHERES.map(s=>`<option value="${s.id}" ${s.id===sel?'selected':''}>${s.e} ${s.name}</option>`).join('');
const phase=()=>phaseOf(today());
const gentle=()=>{const p=phase();return p&&p.gentle};
const ci=()=>S.checkins[today()]||{};
const doneToday=()=>S.tasks.filter(t=>t.date===today()&&t.done).length;
const pad=n=>String(n).padStart(2,'0');
const mm=s=>pad(Math.floor(s/60))+':'+pad(s%60);

function taskRow(t){return `<div class="task ${t.done?'done':''}"><input type="checkbox" data-a="done" data-id="${t.id}" ${t.done?'checked':''}>
<span class="grow" style="flex:1">${esc(t.title)} <span class="tag">${sph(t.sphere).e} ${t.min} мин</span></span>
${t.done?'':`<button class="s" data-a="start" data-id="${t.id}">▶</button><button class="s" data-a="move" data-id="${t.id}" title="Перенести на завтра">→</button>`}
<button class="s" data-a="del" data-id="${t.id}">✕</button></div>`}
const addForm=(d)=>`<div class="card"><input type="text" id="nt" placeholder="Новая задача">
<div class="row" style="margin-top:8px"><select id="ns">${opts()}</select><select id="nm">${[5,10,15,30,60,120].map(m=>`<option value="${m}">${m} мин</option>`).join('')}</select>
<button class="p" data-a="add" data-d="${d}">+ Добавить</button></div></div>`;

function home(){
 const p=phase(),c=ci(),tt=S.tasks.filter(t=>t.date===today()),top=tt.filter(t=>!t.done).slice(0,3),dn=doneToday();
 const pct=tt.length?dn/tt.length:0,pet=pct>=1?'😻':pct>.5?'😺':'🐱';
 const sc=(k)=>`<div class="sc">${[1,2,3,4,5].map(n=>`<button class="${c[k]===n?'on':''}" data-a="ci" data-k="${k}" data-v="${n}">${n}</button>`).join('')}</div>`;
 let h=`<h1>Привет! <i>${new Date().toLocaleDateString('ru',{weekday:'long',day:'numeric',month:'long'})}</i></h1>
 <div class="card"><div class="pet">${pet}${'·'.repeat(0)} ${'· · ·'} 🧶</div><div class="bar"><div style="width:${pct*100}%"></div></div>
 <div class="row"><span class="grow">Сегодня закрыто: ${dn} из ${tt.length}</span><b>${S.xp.filter(x=>x.d===today()).reduce((a,x)=>a+x.amount,0)} XP</b></div></div>`;
 h+=p?`<div class="card ph${p.i}"><b>${p.e} День ${p.day}, ${p.n} фаза</b><div>${p.tip}</div>${p.late?'<i>Цикл, похоже, затянулся — отметь начало в календаре.</i>':''}</div>`
  :`<div class="card">🌙 Хочешь учитывать цикл? Отметь начало месячных в «Календаре».</div>`;
 h+=`<div class="card"><h2>01 Старт дня</h2>Энергия${sc('energy')}<div style="height:8px"></div>Настроение${sc('mood')}
 <div style="height:8px"></div><input type="text" id="main" placeholder="Одна главная вещь сегодня" value="${esc(c.main||'')}">
 ${c.energy&&c.energy<=2&&p?'<i>Низкая энергия — не повод ругать себя'+(p.gentle?': у тебя '+p.n.toLowerCase()+' фаза.':'.')+'</i>':''}</div>`;
 const rest=S.restDone.includes(today());
 h+=`<div class="card"><h2>02 Сегодня главное</h2>${gentle()?'<i>Щадящий день: достаточно 1–2 дел и отдыха.</i>':''}
 ${top.map(taskRow).join('')||'<i>Пока пусто — добавь задачи во вкладке «План».</i>'}
 <div class="task"><span style="flex:1">🌙 15 минут с закрытыми глазами ${rest?'✔':''}</span>${rest?'':'<button class="s p" data-a="startrest">▶ Начать</button>'}</div></div>`;
 return h}

function plan(){
 const t=S.tasks.filter(x=>x.date===planDay);
 let h=`<h1>План дня</h1><div class="row"><button data-a="day" data-n="-1">←</button><b class="grow" style="text-align:center">${planDay===today()?'Сегодня':planDay} <i>${planDay}</i></b><button data-a="day" data-n="1">→</button></div>`;
 for(const s of SPHERES){const l=t.filter(x=>x.sphere===s.id);if(!l.length)continue;
  h+=`<div class="card"><b>${s.e} ${s.name}</b> <span class="m">${l.filter(x=>x.done).length} из ${l.length}</span>${l.map(taskRow).join('')}</div>`}
 return h+addForm(planDay)}

let timerInt;
function timer(){
 const T=S.timer;
 if(T){return `<h1>${T.rest?'Отдых с закрытыми глазами':'Фокус'}</h1><div class="card"><div class="timer" id="tm">--:--</div>
 <div class="m" style="text-align:center">${sph(T.sphere).e} ${esc(T.title||sph(T.sphere).name)}</div>
 <div class="row" style="justify-content:center;margin-top:10px"><button class="p" data-a="stop">${T.rest?'Завершить':'Стоп и записать'}</button><button data-a="cancel">Отмена</button></div></div>`}
 const m=S.sessions.filter(x=>x.d===today()).reduce((a,x)=>a+x.min,0);
 return `<h1>Таймер фокуса</h1><div class="card"><select id="ts" style="width:100%">${opts()}</select>
 <div class="row" style="margin-top:8px"><button class="p grow" data-a="startfocus">▶ Старт</button></div></div>
 <div class="card"><b>Вручную</b><div class="row" style="margin-top:6px"><select id="ms">${opts()}</select><input type="number" id="mn" value="15" style="width:80px"><button data-a="manual">+ мин</button></div></div>
 <div class="card"><div class="row"><span class="grow">🌙 Отдых: 15 минут с закрытыми глазами</span><button class="p" data-a="startrest">▶</button></div>
 <i>Серия: ${restStreak()} дн.</i></div><p class="m">Сегодня в фокусе: ${m} мин</p>`}
function restStreak(){let n=0,d=S.restDone.includes(today())?today():addDays(today(),-1);while(S.restDone.includes(d)){n++;d=addDays(d,-1)}return n}
function tick(){const T=S.timer,el=$('#tm');if(!T||!el)return;const s=Math.floor((Date.now()-T.start)/1000);
 if(T.rest){const left=Math.max(0,900-s);el.textContent=mm(left);if(!left&&!T.ended){T.ended=1;save();beep();}}else el.textContent=mm(s)}
function beep(){try{const a=new AudioContext(),o=a.createOscillator(),g=a.createGain();o.frequency.value=432;o.connect(g);g.connect(a.destination);g.gain.setValueAtTime(.2,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+2.5);o.start();o.stop(a.currentTime+2.5)}catch{}navigator.vibrate&&navigator.vibrate(300)}
function finish(){const T=S.timer;if(!T)return;const min=Math.round((Date.now()-T.start)/60000);
 if(T.rest){if(min>=14||T.ended){addXp(40+Math.min(restStreak(),7)*5,'rest','15 минут отдыха');if(!S.restDone.includes(today()))S.restDone.push(today())}}
 else if(min>=1){S.sessions.push({d:today(),sphere:T.sphere,min,taskId:T.taskId});addXp(min*sph(T.sphere).w,T.sphere,'Фокус '+min+' мин')}
 S.timer=null;save()}

function shop(){
 let h=`<h1>Магазин наград</h1><div class="card"><div class="big">${free()} XP</div><i>свободно · в копилках ${reserved()} · потрачено ${spent()}</i></div>`;
 for(const r of S.rewards){const p=Math.min(1,r.saved/r.price),can=r.saved>=r.price;
  h+=`<div class="card"><div class="row"><b class="grow">${esc(r.name)}</b><span>${r.price} XP</span></div>
  ${r.bought?'<i>✔ Куплено</i>':`<div class="bar"><div style="width:${p*100}%"></div></div><div class="m">в копилке ${r.saved} из ${r.price}${can?'':' · ещё '+(r.price-r.saved)}</div>
  <div class="row" style="margin-top:6px">${[10,50].map(n=>`<button class="s" data-a="put" data-id="${r.id}" data-n="${n}">+${n}</button>`).join('')}
  <button class="s" data-a="put" data-id="${r.id}" data-n="all">+всё</button><button class="s" data-a="take" data-id="${r.id}">вернуть</button>
  ${can?`<button class="s p" data-a="buy" data-id="${r.id}">Купить 🎉</button>`:''}<button class="s" data-a="rdel" data-id="${r.id}">✕</button></div>`}</div>`}
 return h+`<div class="card"><input type="text" id="rn" placeholder="Новая награда или мечта"><div class="row" style="margin-top:8px"><input type="number" id="rp" placeholder="Цена в XP" style="width:130px"><button class="p" data-a="radd">+ Добавить</button></div></div>`}

function cal(){
 const [y,m]=calMonth.split('-').map(Number),first=new Date(y,m-1,1),n=new Date(y,m,0).getDate(),off=(first.getDay()+6)%7;
 let h=`<h1>Календарь</h1><div class="row"><button data-a="month" data-n="-1">←</button><b class="grow" style="text-align:center">${first.toLocaleDateString('ru',{month:'long',year:'numeric'})}</b><button data-a="month" data-n="1">→</button></div><div class="card"><div class="cal">`;
 h+=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>`<div class="h">${d}</div>`).join('')+'<div></div>'.repeat(off);
 for(let d=1;d<=n;d++){const k=`${calMonth}-${pad(d)}`,p=phaseOf(k),has=S.tasks.some(t=>t.date===k&&t.done)||S.xp.some(x=>x.d===k);
  h+=`<div class="${p?'ph'+p.i:''} ${k===today()?'today':''}" data-a="pick" data-d="${k}">${d}${has?'<span class="dot"></span>':''}</div>`}
 h+=`</div><div class="row" style="margin-top:8px">${PH.map((p,i)=>`<span class="tag ph${i}">${p.e} ${p.n}</span>`).join('')}</div></div>
 <div class="card"><h2>Цикл</h2><div class="row"><span class="grow">Длина цикла, дн.</span><input type="number" id="clen" value="${S.cycle.len}" style="width:80px"></div>
 <div class="row" style="margin-top:8px"><button class="p" data-a="period" data-d="${today()}">Месячные начались сегодня</button></div>
 <p class="m">Начала: ${[...S.cycle.periods].sort().slice(-4).join(', ')||'нет'} ${S.cycle.periods.length?'<button class="s" data-a="undoperiod">убрать последнее</button>':''}</p>
 <i>Прогноз приблизительный и не заменяет совет врача. Данные хранятся только в этом браузере.</i></div>`;
 return h}

function more(){
 const wk=[...Array(7)].map((_,i)=>addDays(today(),-i)),pw=[...Array(7)].map((_,i)=>addDays(today(),-7-i));
 const mins=(days)=>{const o={};S.sessions.filter(x=>days.includes(x.d)).forEach(x=>o[x.sphere]=(o[x.sphere]||0)+x.min);return o};
 const a=mins(wk),b=mins(pw),ta=Object.values(a).reduce((x,y)=>x+y,0),tb=Object.values(b).reduce((x,y)=>x+y,0);
 const xw=S.xp.filter(x=>wk.includes(x.d)).reduce((s,x)=>s+x.amount,0),dt=S.tasks.filter(t=>wk.includes(t.date)&&t.done).length;
 let h=`<h1>Сводка недели</h1><div class="card"><b>Куда улетело время</b> <span class="m">${ta} мин ${tb?`(прошлая неделя: ${tb})`:''}</span>`;
 h+=SPHERES.filter(s=>a[s.id]).map(s=>`<div style="margin-top:6px">${s.e} ${s.name} — ${a[s.id]} мин · ${Math.round(a[s.id]/ta*100)}%<div class="bar"><div style="width:${a[s.id]/ta*100}%"></div></div></div>`).join('')||'<br><i>Запусти таймер фокуса — тут появятся данные.</i>';
 h+=`<p>Закрыто задач: ${dt} · XP за неделю: ${xw}</p>`;
 const byPh=[0,1,2,3].map(i=>{const v=wk.filter(d=>(phaseOf(d)||{}).i===i&&S.checkins[d]&&S.checkins[d].energy).map(d=>S.checkins[d].energy);return v.length?`${PH[i].e} ${(v.reduce((x,y)=>x+y)/v.length).toFixed(1)}`:null}).filter(Boolean);
 h+=byPh.length?`<p>Средняя энергия по фазам: ${byPh.join(' · ')}</p>`:'';
 h+=`</div><h2>Уровни сфер</h2>`;
 for(const s of SPHERES){const x=sphereXp(s.id),l=level(x),lo=levelFloor(l),hi=levelFloor(l+1);
  h+=`<div class="card"><div class="row"><b class="grow">${s.e} ${s.name}</b>ур. ${l}</div><div class="bar"><div style="width:${(x-lo)/(hi-lo)*100}%"></div></div><span class="m">${x} XP · до след. ${hi-x}</span></div>`}
 return h+`<div class="card"><h2>Данные</h2><div class="row"><button data-a="export">Экспорт JSON</button><button data-a="import">Импорт</button></div></div>`}

const VIEWS={home,plan,timer,shop,cal,more};
function render(){
 const keep=document.activeElement&&document.activeElement.id;
 $('#view').innerHTML=VIEWS[tab]();
 $('#nav').innerHTML=TABS.map(([k,e,n])=>`<button class="${k===tab?'on':''}" data-a="tab" data-t="${k}"><b>${e}</b>${n}</button>`).join('');
 clearInterval(timerInt);if(S.timer){tick();timerInt=setInterval(tick,1000)}
}
const go=t=>{tab=t;render();scrollTo(0,0)};
const find=id=>S.tasks.find(t=>t.id===id);
const A={
 tab:e=>go(e.t),
 ci:e=>{S.checkins[today()]={...ci(),[e.k]:+e.v};save();if(e.k==='energy'&&!ci().xpGiven){S.checkins[today()].xpGiven=1;addXp(3,'health','Чек-ин')}render()},
 add:e=>{const t=$('#nt').value.trim();if(!t)return;S.tasks.push({id:uid(),title:t,sphere:$('#ns').value,min:+$('#nm').value,date:e.d,done:false});save();render()},
 done:e=>{const t=find(e.id);t.done=!t.done;const had=S.sessions.some(s=>s.taskId===t.id);
  if(t.done)addXp(had?5:Math.max(5,t.min*sph(t.sphere).w),t.sphere,t.title);else{S.xp.push({ts:Date.now(),d:today(),amount:-(had?5:Math.max(5,Math.round(t.min*sph(t.sphere).w))),sphere:t.sphere,reason:'отмена: '+t.title})}save();render()},
 move:e=>{find(e.id).date=addDays(find(e.id).date,1);save();render()},
 del:e=>{S.tasks=S.tasks.filter(t=>t.id!==e.id);save();render()},
 day:e=>{planDay=addDays(planDay,+e.n);render()},
 start:e=>{const t=find(e.id);S.timer={start:Date.now(),sphere:t.sphere,taskId:t.id,title:t.title};save();go('timer')},
 startfocus:()=>{S.timer={start:Date.now(),sphere:$('#ts').value};save();render()},
 startrest:()=>{S.timer={start:Date.now(),sphere:'rest',rest:1,title:'Закрой глаза и дыши'};save();go('timer')},
 stop:()=>{finish();render()},cancel:()=>{S.timer=null;save();render()},
 manual:()=>{const min=+$('#mn').value,s=$('#ms').value;if(min>0){S.sessions.push({d:today(),sphere:s,min});addXp(min*sph(s).w,s,'Вручную '+min+' мин');render()}},
 put:e=>{const r=S.rewards.find(x=>x.id===e.id),n=e.n==='all'?Math.min(free(),r.price-r.saved):Math.min(+e.n,free(),r.price-r.saved);if(n>0){r.saved+=n;save()}render()},
 take:e=>{const r=S.rewards.find(x=>x.id===e.id);r.saved=0;save();render()},
 buy:e=>{const r=S.rewards.find(x=>x.id===e.id);r.bought=true;r.saved=0;save();render();alert('Куплено: '+r.name+' 🎉 Наслаждайся без вины!')},
 rdel:e=>{if(confirm('Удалить награду?')){S.rewards=S.rewards.filter(r=>r.id!==e.id);save();render()}},
 radd:()=>{const n=$('#rn').value.trim(),p=+$('#rp').value;if(n&&p>0){S.rewards.push({id:uid(),name:n,price:p,saved:0,bought:false});save();render()}},
 month:e=>{const [y,m]=calMonth.split('-').map(Number),d=new Date(y,m-1+ +e.n,1);calMonth=ds(d).slice(0,7);render()},
 pick:e=>{planDay=e.d;go('plan')},
 period:e=>{if(!S.cycle.periods.includes(e.d))S.cycle.periods.push(e.d);S.cycle.len=+$('#clen').value||28;save();render()},
 undoperiod:()=>{S.cycle.periods.sort().pop();save();render()},
 export:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='lifegame-'+today()+'.json';a.click()},
 import:()=>{const i=document.createElement('input');i.type='file';i.onchange=async()=>{try{Object.assign(S,JSON.parse(await i.files[0].text()));save();render()}catch{alert('Не удалось прочитать файл')}};i.click()}
};
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(el&&A[el.dataset.a]&&el.type!=='checkbox')A[el.dataset.a](el.dataset)});
document.addEventListener('change',e=>{const el=e.target;if(el.dataset.a==='done')A.done(el.dataset);
 if(el.id==='main'){S.checkins[today()]={...ci(),main:el.value};save()}
 if(el.id==='clen'){S.cycle.len=+el.value||28;save()}});
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
