import {S,today,addDays} from './store.js';
const diff=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5);
export const PH=[
 {n:'Менструальная',e:'🌑',gentle:true,tip:'Энергии мало — это нормально, а не лень. Тепло, вода, железо в еде, лёгкая прогулка. Сегодня достаточно минимума и отдыха.'},
 {n:'Фолликулярная',e:'🌱',tip:'Энергия растёт — ГАЗУЙ! Хорошее время для больших дел: разбор шкафа, новые привычки, сложные задачи.'},
 {n:'Овуляция',e:'🌕',tip:'Пик сил и общительности. Подходит для встреч, договорённостей, дел «на людях». Следи за водой.'},
 {n:'Лютеиновая',e:'🍂',tip:'Энергия плавно падает. Бери дела попроще и рутину, больше сна и белка, меньше кофе. К концу фазы возможен ПМС — планируй щадяще.'}];
export function phaseOf(date){
 const ps=[...S.cycle.periods].sort().filter(p=>p<=date);if(!ps.length)return null;
 const st=ps[ps.length-1],len=+S.cycle.len||28,day=diff(st,date)%len+1,ov=len-14;
 const en=[...(S.cycle.ends||[])].sort().find(x=>x>=st&&diff(st,x)<=10),men=en?Math.min(10,Math.max(2,diff(st,en)+1)):5;
 const i=day<=men?0:day<ov-1?1:day<=ov+1?2:3;
 return {day,i,...PH[i],late:diff(ps[ps.length-1],date)>=len+7};
}
