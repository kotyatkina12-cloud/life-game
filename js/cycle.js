import {S,today,addDays} from './store.js';
const diff=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5);
export const PH=[
 {n:'Менструальная',e:'🌑',gentle:true,tip:'Энергии мало — это нормально, а не лень. Тепло, вода, железо в еде, лёгкая прогулка. Сегодня достаточно минимума и отдыха.'},
 {n:'Фолликулярная',e:'🌱',tip:'Энергия растёт — ГАЗУЙ! Хорошее время для больших дел: разбор шкафа, новые привычки, сложные задачи.'},
 {n:'Овуляция',e:'🌕',tip:'Пик сил и общительности. Подходит для встреч, договорённостей, дел «на людях». Следи за водой.'},
 {n:'Лютеиновая',e:'🍂',tip:'Энергия плавно падает. Бери дела попроще и рутину, больше сна и белка, меньше кофе. К концу фазы возможен ПМС — планируй щадяще.'}];
export function phaseOf(date){
 if(S.nocycle)return null;
 const ps=[...S.cycle.periods].sort().filter(p=>p<=date);if(!ps.length)return null;
 const st=ps[ps.length-1],len=+S.cycle.len||28,day=diff(st,date)%len+1,ov=len-14;
 const en=[...(S.cycle.ends||[])].sort().find(x=>x>=st&&diff(st,x)<=10),men=en?Math.min(10,Math.max(2,diff(st,en)+1)):5;
 const i=day<=men?0:day<ov-1?1:day<=ov+1?2:3;
 return {day,i,fert:day>=ov-5&&day<=ov+1,...PH[i],late:diff(ps[ps.length-1],date)>=len+7};
}
export function cstats(){const ps=[...S.cycle.periods].sort(),g=[];for(let i=1;i<ps.length;i++){const d=diff(ps[i-1],ps[i]);if(d>=18&&d<=50)g.push(d)}
 const r=g.slice(-6),avg=r.length?Math.round(r.reduce((a,b)=>a+b,0)/r.length):+S.cycle.len||28,ml=[];
 ps.forEach(s=>{const en=[...S.cycle.ends].sort().find(x=>x>=s&&diff(s,x)<=10);if(en)ml.push(diff(s,en)+1)});
 return {avg,n:g.length,men:ml.length?Math.round(ml.reduce((a,b)=>a+b,0)/ml.length):0}}
export function forecast(){if(S.nocycle)return null;const ps=[...S.cycle.periods].sort();if(!ps.length)return null;const t=today(),last=ps[ps.length-1],len=+S.cycle.len||28;
 let next=addDays(last,len);const late=Math.max(0,diff(addDays(last,len),t));if(late>0&&late<=7)next=t;else while(next<t)next=addDays(next,len);
 const ov=addDays(next,-14);return {next,toNext:diff(t,next),ov,toOv:diff(t,ov),ovDay:len-14,late:late<=7?late:0}}
