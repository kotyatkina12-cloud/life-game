import {parse,recognizer} from './voice.js';
import {S,SPHERES,save,uid,today,addDays,sph,addXp,earned,free,reserved,spent,sphereXp,level,levelFloor,ds} from './store.js';
import {CATS} from './cats.js';
import {phaseOf,PH,cstats,forecast} from './cycle.js';
const $=s=>document.querySelector(s),esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const TABS=[['home','🏡','Главная'],['plan','✅','План'],['timer','⏱','Фокус'],['lang','🗣','Языки'],['shop','🛍','Награды'],['cal','📅','Календарь'],['more','📊','Ещё']];
let vtext='',vdraft=null,vrec=null,vmsg='',tab='home',selDay=today(),editR=null,pendImg='',game=null,gInt,planDay=today(),calMonth=today().slice(0,7);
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

const streak=(done)=>{let n=0,d=done.includes(today())?today():addDays(today(),-1);while(done.includes(d)){n++;d=addDays(d,-1)}return n};
const TPL=[['Разобрать одну полку','home',15],['Выбросить 5 ненужных вещей','home',10],['Составить список подарков','gifts',15],['Купить один подарок','gifts',30],['Подписать коробки хранения','storage',10],['Сфотографировать вещи для учёта','storage',15],['Прочитать 10 страниц','grow',15],['Прогулка 20 минут','health',20],['Выучить 10 слов','lang',10]];
const WK={strong:['🔥','Усиленная',40],walk:['🚶','5000+ шагов',15],stretch:['🧘','Растяжка',5]};
const weekDays=()=>{const d=new Date(),k=(d.getDay()+6)%7;return [...Array(7)].map((_,i)=>addDays(today(),i-k))};
const woBtns=(d,inp)=>{const cur=S.workout[d];return Object.entries(WK).map(([k,v])=>k==='stretch'
 ?`<span class="row" style="gap:4px"><input type="number" id="${inp}" value="${S.wmin[d]||10}" min="1" style="width:64px"><span class="m">мин</span><button class="${cur===k?'p':''}" data-a="wo" data-k="${k}" data-d="${d}" data-in="${inp}">${v[0]} ${v[1]} · 5 XP/мин</button></span>`
 :`<button class="${cur===k?'p':''}" data-a="wo" data-k="${k}" data-d="${d}">${v[0]} ${v[1]}</button>`).join('')};
const wkOn=d=>!!S.workout[d];
function extras(){const wd=weekDays(),t=today(),goal=S.wgoal,cnt=wd.filter(d=>S.workout[d]==='strong').length,exempt=wd.some(d=>(phaseOf(d)||{}).i===0),cur=S.workout[t],n=wd.filter(wkOn).length;
 let h=`<div class="card hb"><div class="row"><span class="hico">🏋</span><b class="grow" style="letter-spacing:1px;font-size:14px">ТРЕНИРОВКА</b><span class="tag">${n} на неделе</span></div>`;
 for(const [k,v] of Object.entries(WK)){const on=cur===k;
  h+=`<div class="hrow"><div class="grow"><div>${v[0]} ${v[1]}</div><div class="m" style="font-size:13px">${k==='stretch'?'5 XP за минуту':'+'+v[2]+' XP'}${k==='strong'?` · на неделе ${cnt} из ${goal}`:''}</div></div>
  ${k==='stretch'?`<input type="number" id="smin" value="${S.wmin[t]||10}" min="1" style="width:56px"><span class="m">мин</span>`:''}
  <button class="sw ${on?'on':''}" data-a="wo" data-k="${k}" data-d="${t}" data-in="smin" aria-label="отметить"><i></i></button></div>`}
 h+=`<div class="row" style="margin-top:10px"><span class="grow">Усиленных тренировок в неделю</span><button class="mini" data-a="wgoal" data-n="-1">−</button><b>${goal}</b><button class="mini" data-a="wgoal" data-n="1">+</button></div>
 <div class="m" style="margin-top:6px">${wd.map(d=>S.workout[d]?WK[S.workout[d]][0]:'·').join(' ')} <span>Пн–Вс</span></div>
 ${exempt?'<i>Неделя месячных: усиленная не обязательна.</i>':!cur&&cnt<goal&&goal>0?'<i>Сегодня подходит усиленная — осталось '+(goal-cnt)+' на неделе.</i>':''}</div>`;
 return h}
const dword=n=>n%10===1&&n%100!==11?'день':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'дня':'дней';
const hdays=h=>new Set([...h.done,...(h.skip||[]),...(h.part||[])]);
const hstreak=h=>{const a=hdays(h);let n=0,d=a.has(today())?today():addDays(today(),-1);while(a.has(d)){n++;d=addDays(d,-1)}return n};
let showHM=false;
function habitsCard(){const t=today(),ok=S.habits.filter(h=>h.done.includes(t)).length;
 let h=`<div class="card hb"><div class="row"><span class="hico">✓</span><b class="grow" style="letter-spacing:1px;font-size:14px">ПРИВЫЧКИ</b><span class="tag">${ok}/${S.habits.length}</span></div>`;
 for(const x of S.habits){const on=x.done.includes(t),sk=(x.skip||[]).includes(t),pt=(x.part||[]).includes(t),n=hstreak(x);
  h+=`<div class="hrow"><div class="grow"><div>${esc(x.name)}</div><div class="m" style="font-size:13px">${n?n+' '+dword(n)+' подряд':'пока нет серии'}</div></div>
  <button class="sw ${on?'on':''}" data-a="habit" data-id="${x.id}" aria-label="выполнено"><i></i></button>
  <button class="mini ${sk?'on':''}" data-a="hskip" data-id="${x.id}" title="Пропуск без потери серии">−</button>
  <button class="mini ${pt?'on':''}" data-a="hpart" data-id="${x.id}" title="Частично (+5 XP)">○</button></div>`}
 h+=`<div class="row" style="margin-top:10px"><button class="s" data-a="hmonth" style="border-radius:20px">Трекер за месяц</button><input type="text" id="hn" placeholder="Новая привычка" style="flex:1;min-width:120px"><button class="s p" data-a="hadd">+</button></div>`;
 if(showHM){const [y,m]=today().split('-').map(Number),n=new Date(y,m,0).getDate();
  h+=`<div style="margin-top:10px">${S.habits.map(x=>`<div style="margin-top:8px"><span class="m">${esc(x.name)}</span> <button class="s" data-a="hdel" data-id="${x.id}">✕</button><div class="mrow">${[...Array(n)].map((_,i)=>{const k=`${today().slice(0,8)}${pad(i+1)}`;return `<span class="${x.done.includes(k)?'d1':(x.part||[]).includes(k)||(x.skip||[]).includes(k)?'d2':''}" title="${k}"></span>`}).join('')}</div></div>`).join('')}</div>`}
 return h+'</div>'}
const star=(x,y,r,dl)=>`<g transform="translate(${x} ${y}) scale(${r})"><path class="tw" style="animation-delay:${dl}s" d="M0-5Q0 0 5 0Q0 0 0 5Q0 0-5 0Q0 0 0-5Z" fill="#f2b92f"/></g>`;
const scene=pct=>{
 const K=.3,G=150,done=pct>=1,bx=268,B=1.4,bt=`translate(${bx} ${G-58}) scale(${B})`;
 const st=done?'loaf':pct<.15?'walk':pct<.4?'bow':pct<.65?'reach':pct<.9?'pounce':'sit';
 const c=CATS[st],w=c.w*K,h=c.h*K,x=6+Math.min(pct,.97)*(bx-w-52);
 const yarn=(yx)=>`<g transform="translate(${yx} ${G-10}) scale(${B})"><circle cx="0" cy="0" r="7" fill="#d97b8a"/><path d="M-6-2c4 3 9 3 12 0M-7 2c5 3 10 3 14 0M-3 6c3-2 6-6 7-10" stroke="#b9566a" fill="none" stroke-width="1.1"/><path d="M7 2c9 3 14 4 20 4" stroke="#d97b8a" fill="none" stroke-width="1.6" stroke-linecap="round"/></g>`;
 const cat=done?`<g transform="${bt}"><g transform="translate(26 3) scale(.22)"><path d="${c.d}" fill="#17171b" fill-rule="evenodd"/></g></g>`
  :`<g transform="translate(${x} ${G-h})"><g class="${st==='walk'?'catw':''}"><g transform="translate(${w} 0) scale(${-K} ${K})"><path d="${c.d}" fill="#17171b" fill-rule="evenodd"/></g></g></g>`;
 return `<svg viewBox="0 0 400 160" class="scene"><line x1="0" y1="${G}" x2="400" y2="${G}" stroke="#d6d2c6" stroke-width="2" stroke-dasharray="6 8"/>
 <defs><radialGradient id="cu" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#fbe3dc"/><stop offset="1" stop-color="#e9b3a8"/></radialGradient><linearGradient id="rm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9a877"/><stop offset="1" stop-color="#a97545"/></linearGradient></defs>
 ${star(bx-6,70,1.6,0)}${star(bx+26,52,1.3,.5)}${star(bx+66,44,1.8,1)}${star(bx+104,60,1.3,1.5)}${star(bx+122,92,1.5,.8)}${star(bx-18,108,1.1,1.2)}${star(bx+90,84,1,.3)}${star(bx+48,72,.9,1.7)}
 <g transform="${bt}"><ellipse cx="45" cy="42" rx="52" ry="7" fill="#000" opacity=".12"/><ellipse cx="45" cy="24" rx="45" ry="15" fill="#9a6a3f"/><ellipse cx="45" cy="26" rx="38" ry="11" fill="url(#cu)"/><ellipse cx="20" cy="24" rx="12" ry="6" fill="#fff4ec"/></g>
 ${yarn(done?bx-24:x+w+12)}${cat}
 <g transform="${bt}"><path d="M0 25Q3 44 45 44Q87 44 90 25Q84 36 45 36Q6 36 0 25Z" fill="url(#rm)"/><path d="M6 33Q45 44 84 33" stroke="#8a5b34" stroke-width="1" fill="none" stroke-dasharray="3 3"/><path d="M0 25Q10 36 45 36Q80 36 90 25" stroke="#e8c79c" stroke-width="2" fill="none"/></g></svg>`};
const weekCard=()=>{const t=today();let r='';for(let i=0;i<7;i++){const k=addDays(t,i),l=evOf(k);if(!l.length)continue;
  const nm=i===0?'Сегодня':i===1?'Завтра':new Date(k+'T12:00').toLocaleDateString('ru',{weekday:'long',day:'numeric',month:'short'});
  r+=`<div style="margin-top:8px"><b>${nm}</b>${l.map(x=>`<div class="row" style="margin-top:3px"><span class="tag">${x.time||'весь день'}</span><span class="grow">${esc(x.title)}</span><button class="s" data-a="evdel" data-id="${x.id}">✕</button></div>`).join('')}</div>`}
 return `<div class="card"><h2>Планы на неделю</h2>${r||'<span class="m">Пока ничего не запланировано. Нажми на день в календаре и добавь дело.</span>'}<div class="row" style="margin-top:8px"><button class="s" data-a="gocal">Открыть календарь</button></div></div>`};
const poolList=()=>S.pool.split('\n').map(x=>x.trim()).filter(Boolean);
const PHR=[[/убр|помы|разобр|выбро|порядок|шкаф|полк|пыл|стир|глад|уборк|хранен|короб/i,['Один ящик, одна полка — и уже видно разницу. Порядок вокруг — порядок в голове.','Ты не убираешь всё сразу, ты убираешь один кусочек. Поставь таймер на 10 минут.','Через час ты будешь рада, что начала. Сейчас достаточно взять первую вещь.']],
 [/подар|купи|упак|открыт|ёлк|елк|рождеств|праздн/i,['Подарок — это внимание к человеку. Сделай один шаг, и список станет короче.','Рождество любит подготовленных. Одно действие сейчас — и спокойный декабрь.']],
 [/чит|учи|англ|курс|слов|язык|стат|книг/i,['Десять минут каждый день бьют пять часов раз в месяц. Открой и начни.','Ты становишься умнее, пока другие откладывают. Всего один абзац.']],
 [/трен|растяж|зарядк|йог|ходьб|прогул|шаг|спорт/i,['Тело скажет спасибо. Надень удобное — остальное по ходу.','Не нужно идеально, нужно начать. Первые 3 минуты самые трудные.']],
 [/позвон|напиш|ответ|встреч|письм|сообщ/i,['Звонок, который страшно сделать, обычно занимает 3 минуты. Набирай.','Сделаешь сейчас — и этот груз упадёт с плеч.']]];
const GEN=['Самое трудное — начать. Дай этому всего 5 минут.','Не обязательно хорошо, достаточно начать. Дальше пойдёт.','Каждая сделанная вещь — это XP и маленькая победа. Вперёд!','Ты уже выбрала, судьба решила — просто делай первый шаг.','Пять минут — и ты в игре. Остановиться всегда успеешь.'];
const phrase=t=>{const m=PHR.find(x=>x[0].test(t)),l=m&&Math.random()<.8?m[1]:GEN;return l[Math.floor(Math.random()*l.length)]};
const gasCard=()=>{const g=S.gas,n=poolList().length;
 return `<div class="card"><h2>⚡ Дерзай!</h2>${g?`<div class="big" style="font-size:22px">${esc(g.title)}</div><p><i>${esc(g.phrase)}</i></p><div class="row"><button class="p" data-a="gasgo">▶ Начать сейчас</button><button data-a="gas">🎲 Другая</button><button class="s" data-a="gasno">✕</button></div>`
  :`<p class="m">${n?'В списке задач: '+n+'. Нажми — выпадет случайная.':'Сначала впиши список задач (вкладка «План», внизу).'}</p><button class="p" data-a="gas" ${n?'':'disabled'}>Дерзай!</button>`}</div>`};
function home(){
 const p=phase(),c=ci(),tt=S.tasks.filter(t=>t.date===today()),top=tt.filter(t=>!t.done).slice(0,3),dn=doneToday();
 const pct=tt.length?dn/tt.length:0,pet=scene(pct);
 const sc=(k)=>`<div class="sc">${[1,2,3,4,5].map(n=>`<button class="${c[k]===n?'on':''}" data-a="ci" data-k="${k}" data-v="${n}">${n}</button>`).join('')}</div>`;
 let h=`<div class="grid"><h1 class="full">Привет! <i>${new Date().toLocaleDateString('ru',{weekday:'long',day:'numeric',month:'long'})}</i></h1>
 <div class="card"><div class="pet">${pet}</div><div class="bar"><div style="width:${pct*100}%"></div></div>
 <div class="row"><span class="grow">Сегодня закрыто: ${dn} из ${tt.length}</span><b>${S.xp.filter(x=>x.d===today()).reduce((a,x)=>a+x.amount,0)} XP</b></div></div>`;
 const f=forecast();
 if(p){const late=f&&f.late>0?f.late:0,chance=p.fert?(p.day===f.ovDay?'очень высокая':'высокая'):'низкая';
  h+=`<div class="card ph${p.i}"><div class="row" style="gap:14px;flex-wrap:nowrap"><div class="ring" style="--p:${Math.min(100,p.day/(+S.cycle.len||28)*100)}%"><div><b>${p.day}</b><span>день цикла</span></div></div>
  <div class="grow"><b>${p.e} ${p.n} фаза</b><div>${late?`Задержка ${late} дн.`:p.i===0?`Месячные, день ${p.day}`:`Месячные через ${f.toNext} дн.`}</div>
  <div class="m">${p.fert?'💧 Окно зачатия':f.toOv>=0&&p.i<2?'Овуляция через '+f.toOv+' дн.':''} · вероятность зачатия: ${chance}</div></div></div><div style="margin-top:8px">${p.tip}</div>
</div>`}
 else if(!S.nocycle)h+=`<div class="card">🌙 Хочешь учитывать цикл? Отметь начало месячных в «Календаре».</div>`;
 h+=`<div class="card desk">${calHead()}${calGrid(1)}${evPanel()}</div>${gasCard()}${weekCard()}`;
 h+=`<div class="card"><h2>Старт дня</h2>Энергия${sc('energy')}<div style="height:8px"></div>Настроение${sc('mood')}
 <div style="height:8px"></div><input type="text" id="main" placeholder="Одна главная вещь сегодня" value="${esc(c.main||'')}">
 ${c.energy&&c.energy<=2&&p?'<i>Низкая энергия — не повод ругать себя'+(p.gentle?': у тебя '+p.n.toLowerCase()+' фаза.':'.')+'</i>':''}</div>`;
 h+=extras()+habitsCard();
 const rest=S.restDone.includes(today());
 h+=`<div class="card"><h2>Сегодня главное</h2>${gentle()?'<i>Щадящий день: достаточно 1–2 дел и отдыха.</i>':''}
 ${top.map(taskRow).join('')||'<i>Пока пусто — добавь задачи во вкладке «План».</i>'}
 <div class="task"><span style="flex:1">🌙 15 минут с закрытыми глазами ${rest?'✔':''}</span>${rest?'':'<button class="s p" data-a="startrest">▶ Начать</button>'}</div></div></div>`;
 return h}

const voiceCard=()=>{const ok=!!(window.SpeechRecognition||window.webkitSpeechRecognition);
 let h=`<div class="card"><b>🎙 Надиктовать задачи</b><div class="m">Расскажи списком, что нужно сделать: приложение разложит задачи по сферам и прикинет время. Можно сказать «завтра», «во вторник», «на 20 минут».</div>`;
 h+=ok?`<button class="p" data-a="vrec" style="margin-top:8px">${vrec?'⏹ Остановить запись':'🎙 Начать запись'}</button>`:'<div class="m">Запись голоса в этом браузере не поддерживается (нужен Chrome). Можно нажать 🎤 на клавиатуре телефона и надиктовать в поле ниже.</div>';
 h+=`<textarea id="vtext" rows="5" placeholder="Здесь появится текст. Его можно поправить." style="margin-top:8px">${esc(vtext)}</textarea>${vmsg?`<div class="m">${esc(vmsg)}</div>`:''}<button class="s" data-a="vparse" style="margin-top:6px">✨ Разобрать на задачи</button>`;
 if(vdraft){h+=vdraft.length?`<div style="margin-top:10px"><b>Получилось ${vdraft.length}:</b>`+vdraft.map((d,i)=>`<div class="task" style="flex-wrap:wrap"><span style="flex:1 1 100%">${esc(d.title)}${d.date?` <i class="m">${d.date}</i>`:''}</span><select data-vi="${i}" data-k="sphere">${opts(d.sphere)}</select><select data-vi="${i}" data-k="min">${[5,10,15,20,30,45,60,90,120,180].map(m=>`<option value="${m}" ${m===d.min?'selected':''}>${m} мин</option>`).join('')}</select>${d.est?'<span class="m" title="время прикинуто">~</span>':''}<button class="s" data-a="vdel" data-i="${i}">✕</button></div>`).join('')+`<button class="p" data-a="vadd" style="margin-top:8px">Добавить всё в план</button><div class="m">Если дня не названо — задачи попадут на выбранный день (${planDay===today()?'сегодня':planDay}). «~» — время прикинуто приложением.</div></div>`:'<div class="m" style="margin-top:8px">Задач не нашла — попробуй короче, по одной на фразу.</div>'}
 return h+'</div>'};
function plan(){
 const t=S.tasks.filter(x=>x.date===planDay);
 let h=`<h1>План дня</h1><div class="row"><button data-a="day" data-n="-1">←</button><b class="grow" style="text-align:center">${planDay===today()?'Сегодня':planDay} <i>${planDay}</i></b><button data-a="day" data-n="1">→</button></div>`;
 for(const s of SPHERES){const l=t.filter(x=>x.sphere===s.id);if(!l.length)continue;
  h+=`<div class="card"><b>${s.e} ${s.name}</b> <span class="m">${l.filter(x=>x.done).length} из ${l.length}</span>${l.map(taskRow).join('')}</div>`}
 return h+voiceCard()+addForm(planDay)+`<div class="card"><b>Список задач для «Дерзай!»</b><div class="m">По одной задаче на строку. Кнопка «Дерзай!» на главной выберет случайную.</div><textarea id="pool" rows="7" placeholder="Разобрать ящик с документами\nВыбрать подарок для мамы">${esc(S.pool)}</textarea><div class="row" style="margin-top:6px"><span class="grow">Сфера для этих задач</span><select id="gsph">${SPHERES.map(x=>`<option value="${x.id}" ${S.gsph===x.id?'selected':''}>${x.e} ${x.name}</option>`).join('')}</select></div></div>`+`<div class="card"><b>Идеи для задач</b><div class="row" style="margin-top:8px">${TPL.map((t,i)=>`<button class="s" data-a="tpl" data-i="${i}">${sph(t[1]).e} ${t[0]}</button>`).join('')}</div></div>`}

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

const imgSt=r=>{const x=r.ix??50,y=r.iy??50,z=r.iz??1;return `object-position:${x}% ${y}%;transform:scale(${z});transform-origin:${x}% ${y}%`};
function shop(){
 let h=`<h1>Магазин наград</h1><div class="card"><div class="big">${free()} XP</div><i>свободно · в копилках ${reserved()} · потрачено ${spent()}</i></div><div class="rg">`;
 for(const r of S.rewards){const p=Math.min(1,r.saved/r.price),can=r.saved>=r.price;
  h+=`<div class="card rw">${r.img?`<div class="imgbox"><img data-img="${r.id}" src="${r.img}" alt="" style="${imgSt(r)}"></div>`:'<div class="noimg">🎁</div>'}<div class="row"><b class="grow">${esc(r.name)}</b><span>${r.price} XP</span></div>
  ${r.note?`<div class="m">${esc(r.note)}</div>`:''}
  ${r.bought?'<i>✔ Куплено</i>':`<div class="bar"><div style="width:${p*100}%"></div></div><div class="m">в копилке ${r.saved} из ${r.price}${can?'':' · ещё '+(r.price-r.saved)}</div>
  <div class="row" style="margin-top:6px">${[10,50].map(n=>`<button class="s" data-a="put" data-id="${r.id}" data-n="${n}">+${n}</button>`).join('')}
  <button class="s" data-a="put" data-id="${r.id}" data-n="all">+всё</button><button class="s" data-a="take" data-id="${r.id}">вернуть</button>
  ${can?`<button class="s p" data-a="buy" data-id="${r.id}">Купить 🎉</button>`:''}</div>`}
  <div class="row" style="margin-top:6px"><button class="s" data-a="redit" data-id="${r.id}">✎ Изменить</button><button class="s" data-a="rdel" data-id="${r.id}">✕</button></div>
  ${editR===r.id?`<div style="margin-top:8px"><input type="text" id="en" value="${esc(r.name)}"><div style="height:6px"></div><input type="number" id="ep" value="${r.price}"><div style="height:6px"></div>
  <textarea id="eno" placeholder="Комментарий">${esc(r.note||'')}</textarea><div class="row" style="margin-top:6px"><label class="s fl">📷 Картинка<input type="file" accept="image/*" data-a="eimg" data-id="${r.id}" hidden></label>
  ${r.img?`<div class="sl"><label>↔<input type="range" min="0" max="100" value="${r.ix??50}" data-a="ipos" data-k="ix" data-id="${r.id}"></label><label>↕<input type="range" min="0" max="100" value="${r.iy??50}" data-a="ipos" data-k="iy" data-id="${r.id}"></label><label>🔍<input type="range" min="0.6" max="3" step="0.05" value="${r.iz??1}" data-a="ipos" data-k="iz" data-id="${r.id}"></label></div><button class="s" data-a="rimgdel" data-id="${r.id}">убрать фото</button>`:''}<button class="s p" data-a="rsave" data-id="${r.id}">Сохранить</button></div></div>`:''}</div>`}
 return h+`</div><div class="card"><b>Новая награда или мечта</b><div style="height:6px"></div><input type="text" id="rn" placeholder="Название"><div style="height:6px"></div>
 <textarea id="rno" placeholder="Комментарий (необязательно)"></textarea><div class="row" style="margin-top:8px"><input type="number" id="rp" placeholder="Цена в XP" style="width:130px">
 <label class="s fl">📷 ${pendImg?'✔ фото выбрано':'Картинка'}<input type="file" accept="image/*" data-a="nimg" hidden></label><button class="p" data-a="radd">+ Добавить</button></div></div>`}

const isPD=k=>!S.nocycle&&S.cycle.pdays.includes(k)||((phaseOf(k)||{}).i===0&&!S.cycle.off.includes(k));
const evOf=k=>S.events.filter(e=>e.date===k).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
const calHead=()=>{const [y,m]=calMonth.split('-').map(Number);return `<div class="row"><button data-a="month" data-n="-1">←</button><b class="grow" style="text-align:center">${new Date(y,m-1,1).toLocaleDateString('ru',{month:'long',year:'numeric'})}</b><button data-a="month" data-n="1">→</button></div>`};
const calGrid=(mini)=>{const [y,m]=calMonth.split('-').map(Number),first=new Date(y,m-1,1),n=new Date(y,m,0).getDate(),off=(first.getDay()+6)%7;
 let h=`<div class="cal${mini?' mini':''}">`+['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>`<div class="h">${d}</div>`).join('')+'<div></div>'.repeat(off);
 for(let d=1;d<=n;d++){const k=`${calMonth}-${pad(d)}`,p=phaseOf(k),st=isPD(k),en=S.cycle.ends.includes(k),has=S.tasks.some(t=>t.date===k&&t.done)||S.xp.some(x=>x.d===k),ev=evOf(k).length;
  h+=`<div class="${p?'ph'+p.i:''} ${p&&p.fert?'fw':''} ${k===today()?'today':''} ${k===selDay?'sel':''}" data-a="pick" data-d="${k}">${d}${st?'<span class="bl">🩸</span>':''}${en?'<span class="bl">✔</span>':''}${ev?'<span class="evd"></span>':''}${has?'<span class="dot"></span>':''}</div>`}
 return h+`</div>${S.nocycle?'':`<div class="row" style="margin-top:8px">${PH.map((p,i)=>`<span class="tag ph${i}">${p.e} ${p.n}</span>`).join('')}<span class="tag fwt">💧 Окно зачатия</span></div>`}<div class="row" style="margin-top:6px"><span class="tag"><span class="evd" style="position:static;display:inline-block"></span> план</span></div>`};
const evPanel=()=>{const l=evOf(selDay);return `<div style="margin-top:12px"><b>Планы на этот день</b>${l.map(x=>`<div class="row" style="margin-top:4px"><span class="tag">${x.time||'весь день'}</span><span class="grow">${esc(x.title)}</span><button class="s" data-a="evdel" data-id="${x.id}">✕</button></div>`).join('')||' <span class="m">пока нет</span>'}
 <div class="row" style="margin-top:6px"><input type="text" id="evt" placeholder="Например: маникюр" style="flex:1;min-width:120px"><input type="time" id="evtime" style="width:110px"><button class="p s" data-a="evadd">+</button></div></div>`};
function cal(){
 let h=`<h1>Календарь</h1>${calHead()}<div class="card">${calGrid(0)}</div>`;
 const f=forecast(),cs=cstats();

 if(!S.nocycle)h+=`<div class="card"><h2>Цикл</h2><div class="row"><span class="grow">Длина цикла, дн.</span><input type="number" id="clen" value="${S.cycle.len}" style="width:80px"></div>
 <div class="row" style="margin-top:8px"><button class="p" data-a="period" data-d="${today()}">Месячные начались сегодня</button></div>
 <p class="m">Окончания: ${[...S.cycle.ends].sort().slice(-4).join(', ')||'нет'}<br>Начала: ${[...S.cycle.periods].sort().slice(-4).join(', ')||'нет'} ${S.cycle.periods.length?'<button class="s" data-a="undoperiod">убрать последнее</button>':''}</p>
 ${f?`<p class="m">Следующие месячные ≈ ${f.next}; овуляция ≈ ${f.ov}.</p>`:''}<p class="m">Средний цикл по твоим отметкам: ${cs.n?cs.avg+' дн.':'пока мало данных'}${cs.men?'; месячные ≈ '+cs.men+' дн.':''} ${cs.n&&cs.avg!==+S.cycle.len?'<button class="s" data-a="uselen" data-v="'+cs.avg+'">взять как длину цикла</button>':''}</p><i>Прогноз приблизительный и не заменяет совет врача. Данные хранятся только в этом браузере.</i></div>`;
 return h+dayPanel()}
function dayPanel(){const p=phaseOf(selDay),isP=S.cycle.periods.includes(selDay),isE=S.cycle.ends.includes(selDay),pd=isPD(selDay),xp=S.xp.filter(x=>x.d===selDay).reduce((a,x)=>a+x.amount,0),tt=S.tasks.filter(t=>t.date===selDay),cur=S.workout[selDay],fut=selDay>today();
 return `<div class="card"><h2>${new Date(selDay+'T12:00').toLocaleDateString('ru',{day:'numeric',month:'long',weekday:'long'})}</h2>
 ${p&&!S.nocycle?`<div>${p.e} день ${p.day}, ${p.n} фаза</div>`:''}<div class="m">XP за день: ${xp} · задач: ${tt.filter(t=>t.done).length} из ${tt.length}</div>
 ${S.nocycle?'':` <div style="margin-top:10px"><b>Месячные</b></div><div class="row" style="margin-top:6px">
 <button class="${pd?'p':''}" data-a="pday" data-d="${selDay}">🩸 ${pd?'Показаны в этот день (скрыть)':'Не показаны (показать)'}</button>
 <button class="${isP?'':'p'}" data-a="${isP?'unperiod':'period'}" data-d="${selDay}">${isP?'Убрать «начались»':'Начались в этот день'}</button>
 <button class="${isE?'':'p'}" data-a="${isE?'unend':'endp'}" data-d="${selDay}">${isE?'Убрать «закончились»':'✔ Закончились в этот день'}</button></div>`}
 ${evPanel()}
 <div style="margin-top:12px"><b>Тренировка в этот день</b> ${cur?`<span class="m">записано: ${WK[cur][1]}${S.wmin[selDay]?' '+S.wmin[selDay]+' мин':''}</span>`:''}</div>
 ${fut?'<i>День ещё не наступил.</i>':`<div class="row" style="margin-top:6px">${woBtns(selDay,'smin2')}</div>`}
 <div class="row" style="margin-top:10px"><button data-a="topian">Открыть план дня</button></div></div>`}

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
 return h+`<div class="card"><h2>Данные</h2><div class="row"><button data-a="export">Экспорт JSON</button><button data-a="import">Импорт</button></div></div><div class="card"><h2>Женский цикл</h2><div class="m">Месячные, фазы, прогноз и связанные советы.</div><button data-a="cytoggle" style="margin-top:6px">${S.nocycle?'Включить функции цикла':'Отключить все функции цикла'}</button></div><div class="card"><h2>Приложение</h2><button data-a="upd">🔄 Проверить обновление</button></div>`}

const OWN=()=>S.words.split('\n').map(l=>l.split(/\s+[-–—;]\s+|\t/)).filter(a=>a.length>=2&&a[0].trim()&&a[1].trim()).map(a=>[a[0].trim(),a[1].trim()]);
function nextQ(){const w=OWN(),a=w[Math.floor(Math.random()*w.length)],rev=Math.random()<.5,ans=a[rev?0:1];
 const o=new Set([ans]);let n=0;while(o.size<Math.min(4,w.length)&&n++<50){const b=w[Math.floor(Math.random()*w.length)];o.add(b[rev?0:1])}
 game.q={word:a[rev?1:0],ans,opts:[...o].sort(()=>Math.random()-.5)}}
function lang(){
 const best=Math.max(0,...S.games.map(g=>g.score));
 if(game&&game.run){return `<h1>Языковая минутка</h1><div class="card"><div class="row"><b class="grow">Счёт: ${game.score}</b><span class="m">ошибок ${game.err}</span><b id="gt">${game.left}</b></div>
 <div class="bar"><div id="gb" style="width:${game.left/60*100}%"></div></div><div class="big" style="text-align:center;margin:18px 0">${esc(game.q.word)}</div>
 <div class="opts">${game.q.opts.map((o,i)=>`<button data-a="ans" data-i="${i}">${esc(o)}</button>`).join('')}</div></div>`}
 return `<h1>Языковая минутка</h1><div class="card"><p>60 секунд: выбирай правильный перевод как можно быстрее. +2 XP за верный ответ, −1 за ошибку.</p>
 ${game?`<div class="big">Итог: ${game.score} верно</div><div class="m">ошибок ${game.err} · получено ${game.xp} XP</div>`:''}
 <p class="m">Рекорд: ${best} · слов в списке: ${OWN().length}</p>${OWN().length<4?'<i>Добавь минимум 4 слова ниже.</i>':''}<button class="p" data-a="gstart" ${OWN().length<4?'disabled':''}>▶ Начать</button></div>
 <div class="card"><b>Мои слова</b><div class="m">Одна пара на строку: слово - перевод</div><textarea id="words" rows="8">${esc(S.words)}</textarea></div>`}
const VIEWS={lang,home,plan,timer,shop,cal,more};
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
 radd:()=>{const n=$('#rn').value.trim(),p=+$('#rp').value;if(n&&p>0){S.rewards.push({id:uid(),name:n,price:p,saved:0,bought:false,note:$('#rno').value.trim(),img:pendImg});pendImg='';save();render()}},
 redit:e=>{editR=editR===e.id?null:e.id;render()},
 rsave:e=>{const r=S.rewards.find(x=>x.id===e.id);r.name=$('#en').value.trim()||r.name;r.price=+$('#ep').value||r.price;r.note=$('#eno').value.trim();editR=null;save();render()},
 rimgdel:e=>{S.rewards.find(x=>x.id===e.id).img='';save();render()},
 wo:e=>{const d=e.d||today();if(d>today())return;const old=S.workout[d],min=e.k==='stretch'?Math.max(1,+($('#'+e.in)||{}).value||10):0;
  if(old){addXp(-(S.wxp[d]||0),'health','отмена: тренировка',d);delete S.workout[d];delete S.wmin[d];delete S.wxp[d]}
  if(!(old===e.k&&(e.k!=='stretch'||S.wmin[d]===min))){const xp=e.k==='stretch'?min*5:WK[e.k][2];S.workout[d]=e.k;S.wxp[d]=xp;if(min)S.wmin[d]=min;addXp(xp,'health','Тренировка: '+WK[e.k][1]+(min?' '+min+' мин':''),d)}
  save();render()},
 pday:e=>{const k=e.d,derived=(phaseOf(k)||{}).i===0,on=isPD(k);
  S.cycle.pdays=S.cycle.pdays.filter(x=>x!==k);S.cycle.off=S.cycle.off.filter(x=>x!==k);
  if(on){if(derived)S.cycle.off.push(k)}else if(!derived)S.cycle.pdays.push(k);save();render()},
 habit:e=>{const h=S.habits.find(x=>x.id===e.id),t=today();h.skip=h.skip||[];h.part=h.part||[];
  if(h.part.includes(t)){h.part.splice(h.part.indexOf(t),1);addXp(-5,h.sphere,'отмена: '+h.name)}
  h.skip=h.skip.filter(d=>d!==t);const i=h.done.indexOf(t);
  if(i<0){h.done.push(t);addXp(10,h.sphere,h.name)}else{h.done.splice(i,1);addXp(-10,h.sphere,'отмена: '+h.name)}save();render()},
 hskip:e=>{const h=S.habits.find(x=>x.id===e.id),t=today();h.skip=h.skip||[];h.part=h.part||[];
  if(h.done.includes(t)){h.done.splice(h.done.indexOf(t),1);addXp(-10,h.sphere,'отмена: '+h.name)}
  if(h.part.includes(t)){h.part.splice(h.part.indexOf(t),1);addXp(-5,h.sphere,'отмена: '+h.name)}
  h.skip.includes(t)?h.skip.splice(h.skip.indexOf(t),1):h.skip.push(t);save();render()},
 hpart:e=>{const h=S.habits.find(x=>x.id===e.id),t=today();h.skip=h.skip||[];h.part=h.part||[];
  if(h.done.includes(t)){h.done.splice(h.done.indexOf(t),1);addXp(-10,h.sphere,'отмена: '+h.name)}
  h.skip=h.skip.filter(d=>d!==t);
  if(h.part.includes(t)){h.part.splice(h.part.indexOf(t),1);addXp(-5,h.sphere,'отмена: '+h.name)}else{h.part.push(t);addXp(5,h.sphere,h.name+' (частично)')}save();render()},
 hmonth:()=>{showHM=!showHM;render()},
 hadd:()=>{const n=$('#hn').value.trim();if(n){S.habits.push({id:uid(),name:n,sphere:'grow',done:[]});save();render()}},
 hdel:e=>{if(confirm('Удалить привычку?')){S.habits=S.habits.filter(h=>h.id!==e.id);save();render()}},
 tpl:e=>{const t=TPL[+e.i];S.tasks.push({id:uid(),title:t[0],sphere:t[1],min:t[2],date:planDay,done:false});save();render()},
 endp:e=>{if(!S.cycle.ends.includes(e.d))S.cycle.ends.push(e.d);save();render()},
 unend:e=>{S.cycle.ends=S.cycle.ends.filter(d=>d!==e.d);save();render()},
 unperiod:e=>{S.cycle.periods=S.cycle.periods.filter(d=>d!==e.d);save();render()},
 gocal:()=>go('cal'),
 vrec:()=>{if(vrec){vrec.stop();return}vmsg='';vrec=recognizer((f,i)=>{vtext=(f+i).trim();const t=$('#vtext');if(t)t.value=vtext},(err)=>{vrec=null;if(err)vmsg='Нет доступа к микрофону — разреши его в настройках браузера.';render()});if(!vrec){vmsg='Запись не поддерживается.';render();return}try{vrec.start()}catch(_){vrec=null;return}render()},
 vparse:()=>{const t=$('#vtext');if(t)vtext=t.value;vdraft=parse(vtext);render()},
 vdel:e=>{vdraft.splice(+e.i,1);render()},
 vadd:()=>{for(const d of vdraft)S.tasks.push({id:uid(),title:d.title,sphere:d.sphere,min:d.min,date:d.date||planDay,done:false});vdraft=null;vtext='';save();render()},
 wgoal:e=>{S.wgoal=Math.max(0,Math.min(7,S.wgoal+ +e.n));save();render()},
 gas:()=>{const l=poolList();if(!l.length)return;let t;do t=l[Math.floor(Math.random()*l.length)];while(l.length>1&&S.gas&&t===S.gas.title);S.gas={title:t,phrase:phrase(t)};save();render()},
 gasno:()=>{S.gas=null;save();render()},
 gasgo:()=>{const g=S.gas;if(!g)return;if(S.timer){go('timer');return}const id=uid();S.tasks.push({id,title:g.title,sphere:S.gsph,min:15,date:today(),done:false});const l=poolList(),i=l.indexOf(g.title);if(i>=0){l.splice(i,1);S.pool=l.join('\n')}S.gas=null;S.timer={start:Date.now(),sphere:S.gsph,taskId:id,title:g.title};save();go('timer')},
 cytoggle:()=>{S.nocycle=!S.nocycle;save();render()},
 evadd:()=>{const t=($('#evt')||{}).value.trim();if(!t)return;S.events.push({id:uid(),date:selDay,time:($('#evtime')||{}).value||'',title:t});save();render()},
 evdel:e=>{S.events=S.events.filter(x=>x.id!==e.id);save();render()},
 uselen:e=>{S.cycle.len=+e.v;save();render()},
 topian:()=>{planDay=selDay;go('plan')},
 gstart:()=>{game={run:1,score:0,err:0,left:60,xp:0};nextQ();render();clearInterval(gInt);gInt=setInterval(()=>{game.left--;if(game.left<=0){clearInterval(gInt);game.run=0;game.xp=Math.max(0,game.score*2-game.err);addXp(game.xp,'lang','Языковая минутка');S.games.push({d:today(),score:game.score,err:game.err});if(game.xp)S.sessions.push({d:today(),sphere:'lang',min:1});save();if(tab==='lang')render()}else{const t=$('#gt');if(t){t.textContent=game.left;$('#gb').style.width=game.left/60*100+'%'}}},1000)},
 ans:e=>{if(!game||!game.run)return;if(game.q.opts[+e.i]===game.q.ans)game.score++;else game.err++;nextQ();render()},
 upd:async()=>{try{const r=await navigator.serviceWorker.getRegistration();r&&await r.update()}catch{}location.reload()},
 month:e=>{const [y,m]=calMonth.split('-').map(Number),d=new Date(y,m-1+ +e.n,1);calMonth=ds(d).slice(0,7);render()},
 pick:e=>{selDay=e.d;render()},
 period:e=>{if(!S.cycle.periods.includes(e.d))S.cycle.periods.push(e.d);S.cycle.len=+($('#clen')||{}).value||S.cycle.len||28;save();render()},
 undoperiod:()=>{S.cycle.periods.sort().pop();save();render()},
 export:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='lifegame-'+today()+'.json';a.click()},
 import:()=>{const i=document.createElement('input');i.type='file';i.onchange=async()=>{try{Object.assign(S,JSON.parse(await i.files[0].text()));save();render()}catch{alert('Не удалось прочитать файл')}};i.click()}
};
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(el&&A[el.dataset.a]&&el.type!=='checkbox'&&el.type!=='file'&&!el.closest('label'))A[el.dataset.a](el.dataset)});
const shrink=f=>new Promise(res=>{const im=new Image();im.onload=()=>{const k=Math.min(1,520/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.78))};im.src=URL.createObjectURL(f)});
document.addEventListener('change',async e=>{const el=e.target;
 if(el.dataset&&el.dataset.vi!==undefined){vdraft[+el.dataset.vi][el.dataset.k]=el.dataset.k==='min'?+el.value:el.value;return}
 if(el.id==='vtext'){vtext=el.value;return}
 if(el.dataset.a==='nimg'&&el.files[0]){pendImg=await shrink(el.files[0]);render()}
 if(el.dataset.a==='eimg'&&el.files[0]){S.rewards.find(x=>x.id===el.dataset.id).img=await shrink(el.files[0]);save();render()}
 if(el.id==='words'){S.words=el.value;save()}if(el.dataset.a==='done')A.done(el.dataset);
 
 if(el.id==='main'){S.checkins[today()]={...ci(),main:el.value};save()}
 if(el.id==='pool'){S.pool=el.value;save()}if(el.id==='gsph'){S.gsph=el.value;save()}
 if(el.id==='clen'){S.cycle.len=+el.value||28;save()}});
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{});
if('serviceWorker' in navigator){let had=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!S.timer)location.reload();had=true})}

document.addEventListener('paste',async e=>{if(tab!=='shop')return;const it=[...(e.clipboardData||{}).items||[]].find(i=>i.type.startsWith('image/'));if(!it)return;
 e.preventDefault();const img=await shrink(it.getAsFile());
 if(editR){S.rewards.find(x=>x.id===editR).img=img;save()}else pendImg=img;render()});

document.addEventListener('input',e=>{const el=e.target;if(el.dataset.a!=='ipos')return;const r=S.rewards.find(x=>x.id===el.dataset.id);r[el.dataset.k]=+el.value;
 const im=document.querySelector(`img[data-img="${r.id}"]`);if(im)im.style.cssText=imgSt(r);save()});
