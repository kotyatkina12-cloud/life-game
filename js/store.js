const KEY='lifegame.v1';
export const SPHERES=[
 {id:'home',name:'Дом и порядок',e:'🏠',w:1},{id:'gifts',name:'Подарки и праздники',e:'🎁',w:1},
 {id:'storage',name:'Система хранения',e:'📦',w:1},{id:'grow',name:'Саморазвитие',e:'📚',w:1.2},
 {id:'health',name:'Здоровье',e:'💪',w:1.2},{id:'rest',name:'Отдых',e:'🌙',w:1.5}];
const def=()=>({tasks:[],sessions:[],checkins:{},xp:[],rewards:[
 {id:'r1',name:'Вкусный кофе в кафе',price:100,saved:0,bought:false},
 {id:'r2',name:'Вечер сериала без вины',price:200,saved:0,bought:false},
 {id:'r3',name:'Мечта (замени на свою)',price:5000,saved:0,bought:false}],
 cycle:{periods:[],len:28},restDone:[]});
export let S=(()=>{try{return Object.assign(def(),JSON.parse(localStorage.getItem(KEY)))}catch{return def()}})();
export const save=()=>localStorage.setItem(KEY,JSON.stringify(S));
export const uid=()=>Math.random().toString(36).slice(2,9);
export const ds=d=>{d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
export const today=()=>ds();
export const addDays=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return ds(d)};
export const sph=id=>SPHERES.find(s=>s.id===id)||SPHERES[0];
export function addXp(amount,sphere,reason){S.xp.push({ts:Date.now(),d:today(),amount:Math.round(amount),sphere,reason});save()}
export const earned=()=>S.xp.reduce((a,x)=>a+x.amount,0);
export const reserved=()=>S.rewards.reduce((a,r)=>a+(r.bought?0:r.saved),0);
export const spent=()=>S.rewards.reduce((a,r)=>a+(r.bought?r.price:0),0);
export const free=()=>earned()-spent()-reserved();
export const sphereXp=id=>S.xp.filter(x=>x.sphere===id).reduce((a,x)=>a+x.amount,0);
export const level=xp=>Math.floor(Math.sqrt(xp/50))+1;
export const levelFloor=l=>50*(l-1)**2;
