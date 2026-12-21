const KEY='lifegame.v1';
export const SPHERES=[
 {id:'home',name:'Дом и порядок',e:'🏠',w:1},{id:'gifts',name:'Подарки и праздники',e:'🎁',w:1},
 {id:'storage',name:'Система хранения',e:'📦',w:1},{id:'grow',name:'Саморазвитие',e:'📚',w:1.2},
 {id:'health',name:'Здоровье',e:'💪',w:1.2},{id:'lang',name:'Языки',e:'🗣',w:1.2},{id:'rest',name:'Отдых',e:'🌙',w:1.5}];
const def=()=>({tasks:[],sessions:[],checkins:{},xp:[],rewards:[
 {id:'r1',name:'Вкусный кофе в кафе',price:100,saved:0,bought:false,note:'',img:''},
 {id:'r2',name:'Вечер сериала без вины',price:200,saved:0,bought:false,note:'',img:''},
 {id:'r4',name:'Маска и ванна с пеной',price:300,saved:0,bought:false,note:'',img:''},
 {id:'r5',name:'Новая книга',price:600,saved:0,bought:false,note:'',img:''},
 {id:'r3',name:'Мечта (замени на свою)',price:5000,saved:0,bought:false,note:'Добавь картинку и комментарий ✎',img:''}],
 cycle:{periods:[],ends:[],len:28},workout:{},restDone:[],water:{},games:[],
 habits:[{id:'h1',name:'Зарядка 5 минут',sphere:'health',done:[]},{id:'h2',name:'Убрать одну зону 10 минут',sphere:'home',done:[]},{id:'h3',name:'Прочитать 10 страниц',sphere:'grow',done:[]}],
 words:`apple - яблоко
house - дом
gift - подарок
dream - мечта
tired - уставший
to choose - выбирать
to remember - помнить
to forget - забывать
happy - счастливый
always - всегда
never - никогда
shelf - полка
drawer - ящик
to clean - убирать
to buy - покупать
to learn - учить
strong - сильный
quickly - быстро
beautiful - красивый
to rest - отдыхать
friend - друг
winter - зима
cheap - дешёвый
expensive - дорогой
to wait - ждать`});
export let S=(()=>{try{return Object.assign(def(),JSON.parse(localStorage.getItem(KEY)))}catch{return def()}})();
S.cycle.ends=S.cycle.ends||[];S.workout=S.workout||{};S.wgoal=Number.isInteger(S.wgoal)?S.wgoal:3;S.wmin=S.wmin||{};S.wxp=S.wxp||{};S.cycle.pdays=S.cycle.pdays||[];S.cycle.off=S.cycle.off||[];S.cycle.log=S.cycle.log||{};S.events=S.events||[];S.pool=S.pool||'';S.gsph=S.gsph||'home';S.nocycle=!!S.nocycle;S.gas=S.gas||null;
for(const d in S.workout)if(S.workout[d]==='home'){S.workout[d]='stretch';S.wmin[d]=4;S.wxp[d]=20}
export const save=()=>localStorage.setItem(KEY,JSON.stringify(S));
export const uid=()=>Math.random().toString(36).slice(2,9);
export const ds=d=>{d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
export const today=()=>ds();
export const addDays=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return ds(d)};
export const sph=id=>SPHERES.find(s=>s.id===id)||SPHERES[0];
export function addXp(amount,sphere,reason,d){S.xp.push({ts:Date.now(),d:d||today(),amount:Math.round(amount),sphere,reason});save()}
export const earned=()=>S.xp.reduce((a,x)=>a+x.amount,0);
export const reserved=()=>S.rewards.reduce((a,r)=>a+(r.bought?0:r.saved),0);
export const spent=()=>S.rewards.reduce((a,r)=>a+(r.bought?r.price:0),0);
export const free=()=>earned()-spent()-reserved();
export const sphereXp=id=>S.xp.filter(x=>x.sphere===id).reduce((a,x)=>a+x.amount,0);
export const level=xp=>Math.floor(Math.sqrt(xp/50))+1;
export const levelFloor=l=>50*(l-1)**2;
