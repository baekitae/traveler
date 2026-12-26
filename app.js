{
/* Traveler — 여행 일정·동선·현지 정보 웹앱 (GitHub Pages + Supabase) */
const SB_URL='https://dwlpwsgkyepqmkgazrjf.supabase.co',SB_KEY='sb_publishable_qm51RT7nZLiLuGtWFYoNBw_boUqU_A8';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const sysReduce=matchMedia('(prefers-reduced-motion: reduce)').matches;let reduce=sysReduce&&!lsGet('tr-motion');if(sysReduce&&!reduce)document.documentElement.classList.add('motion-ok');
const SPK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';

/* ---------- 통화·언어 목록 ---------- */
const CURS={CNY:['위안','¥'],JPY:['엔','¥'],USD:['달러','$'],EUR:['유로','€'],HKD:['홍콩달러','HK$'],TWD:['대만달러','NT$'],THB:['바트','฿'],VND:['동','₫'],SGD:['싱가포르달러','S$'],PHP:['페소','₱'],MYR:['링깃','RM'],IDR:['루피아','Rp'],AUD:['호주달러','A$'],GBP:['파운드','£'],CHF:['프랑','CHF'],CAD:['캐나다달러','C$'],KRW:['원','₩']};
const LANGS={'zh-CN':['중국어','请带我去：','Qǐng dài wǒ qù …','기사님께 보여주기'],'zh-TW':['중국어(대만)','請帶我去：','Qǐng dài wǒ qù …','기사님께 보여주기'],'ja-JP':['일본어','ここまでお願いします：','Koko made onegaishimasu','기사님께 보여주기'],'en-US':['영어','Please take me to: ','','기사님께 보여주기'],'th-TH':['태국어','ไปที่นี่ครับ/ค่ะ: ','Pai thi ni','기사님께 보여주기'],'vi-VN':['베트남어','Cho tôi đến: ','','기사님께 보여주기'],'fr-FR':['프랑스어','Emmenez-moi ici : ','','기사님께 보여주기'],'es-ES':['스페인어','Lléveme aquí: ','','기사님께 보여주기'],'it-IT':['이탈리아어','Mi porti qui: ','','기사님께 보여주기'],'de-DE':['독일어','Bitte bringen Sie mich hierhin: ','','기사님께 보여주기'],'ko-KR':['한국어','여기로 가 주세요: ','','기사님께 보여주기']};
const PACK_BASE=['여권 (유효기간 넉넉한지)','항공권·숙소 예약 확인','로밍·eSIM·유심 준비','해외결제 카드 2장','소액 현지 현금','여행자 보험','보조배터리 (기내 반입만)','멀티 어댑터','상비약','현지 지도·번역 앱 설치'];

/* ---------- 상태 ---------- */
let sb=null,CODE=lsGet('tr-code'),ME=lsGet('tr-name')||'',TRIP=null,REV=0,chan=null,online=false;
let T={},S={days:[]},L={exp:[],diary:[],pack:[]};
let anim=0,D=0,at=0,moving=false,auto=false,pick=false,tab='todo',vb={x:0,y:0,w:10,h:10},px=1,whole=false,meXY=[0,0],meBob=0,face=1;
let LON0=127,LAT0=37.5,KX=88.4;
const place=id=>(T.places||{})[id]||{ko:'(지워진 장소)',zh:'',lon:LON0,lat:LAT0,todo:[],ph:[]};
const U=1000;/* 지도 내부 단위: 미터 (아이폰 렌더링 정밀도 문제 방지) */
const P=(lon,lat)=>[(lon-LON0)*KX*U,-(lat-LAT0)*111.2*U];
const unP=(x,y)=>[x/U/KX+LON0,-y/U/111.2+LAT0];
const pos=p=>{const l=place(p.pid);return P(l.lon,l.lat)};
const isHotel=id=>!!place(id).stay;
const PCAT={stay:'숙소',sight:'관광지',food:'맛집',cafe:'카페·디저트',shop:'쇼핑',move:'공항·이동',etc:'기타'},CORD=['stay','move','sight','food','cafe','shop','etc'],AORD=['난징동루·인민광장','와이탄·북와이탄','푸동·루자주이','신천지·티엔즈팡·예원','프랑스 조계지','징안·서쪽','근교','배달',''];
const hotelIds=()=>Object.keys(T.places||{}).filter(isHotel);
const lastDay=()=>D===S.days.length-1;
const prevStay=()=>D>0?(S.days[D-1].stay||''):'';
const MODES0={walk:{ko:'도보',v:4.2,add:0,how:'걸어서 이동해요.'},metro:{ko:'지하철',v:26,add:12,how:'지하철·전철로 이동해요. 현지 교통카드나 모바일 승차권을 준비하세요.'},taxi:{ko:'택시',v:24,add:6,how:'택시나 차량 호출 앱으로 이동해요. 목적지 현지어 이름을 크게 띄워 보여주세요.'},bus:{ko:'버스',v:18,add:10,how:'버스로 이동해요.'},ferry:{ko:'페리',v:10,add:8,how:'배로 이동해요.'}};
let MODES=MODES0;
const pts=()=>{const d=S.days[D];if(!d)return[];const ps0=prevStay(),a=(d.fromHotel&&ps0?[{pid:ps0,start:true}]:[]).concat(d.stops||[]),st=d.stay||'';
  if(!lastDay()&&st&&(!a.length||a[a.length-1].pid!==st))a.push({pid:st,end:true,time:d.backTime||'',mode:d.backMode||'taxi'});return a};
const ctrlPt=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1];return[(a[0]+b[0])/2-dy*.18,(a[1]+b[1])/2+dx*.18]};
const bez=(a,c,b,t)=>[(1-t)**2*a[0]+2*(1-t)*t*c[0]+t*t*b[0],(1-t)**2*a[1]+2*(1-t)*t*c[1]+t*t*b[1]];
const km=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])/U;
const svg=$('#map'),fig=$('#fig');
const sym=()=>T.sym||'',cname=()=>T.curName||'';

/* ---------- 공통 도구 ---------- */
let tt;function toast(m){const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),2000)}
async function copy(t){try{await navigator.clipboard.writeText(t);toast('복사했어요: '+t.split('\n')[0])}catch(e){
  const ta=document.createElement('textarea');ta.value=t;ta.style.cssText='position:fixed;top:0;left:0;opacity:0';document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}ta.remove();toast(ok?'복사했어요':'복사가 막혀 있어요. 글자를 길게 눌러 복사해 주세요')}}
let voice=null;const pickVoice=()=>{try{const lg=(T.lang||'zh-CN').toLowerCase(),v=speechSynthesis.getVoices();voice=v.find(x=>x.lang.toLowerCase().replace('_','-')===lg)||v.find(x=>x.lang.toLowerCase().startsWith(lg.slice(0,2)))||null}catch(e){}};
try{speechSynthesis.addEventListener('voiceschanged',pickVoice)}catch(e){}
function say(t){t=String(t).replace(/……|…/g,'').split('\n')[0];
  if(!('speechSynthesis' in window)){toast('이 기기에서는 음성 읽기를 지원하지 않아요');return}
  try{speechSynthesis.cancel();if(!voice)pickVoice();const u=new SpeechSynthesisUtterance(t);u.lang=T.lang||'zh-CN';if(voice)u.voice=voice;u.rate=$('#slow').checked?.75:1;speechSynthesis.speak(u)}catch(e){toast('음성 읽기를 시작하지 못했어요')}}
const FAV=' ❤️',nm=l=>esc(l.ko)+(l.fav?`<span class="fav" title="와이프 픽">${FAV}</span>`:'');
const oimg=u=>/^(img\/|https:)/.test(u)?`<img src="${esc(u)}" loading="lazy" alt="주문 화면">`:img(u);
function ordHtml(k,l){if(!(l.orders||[]).length)return'';return`<div class="ords">${l.orders.map((o,i)=>`<div class="od"><div class="oh"><b class="zh">${esc(o.zh)}</b><span>${esc(o.ko||'')}${o.price?` · <em>${esc(o.price)}</em>`:''}</span></div>${o.note?`<p class="on">${esc(o.note)}</p>`:''}
  <ol>${(o.lines||[]).map(x=>`<li><span class="zh">${esc(x[0])}</span> <small>${esc(x[1]||'')}</small></li>`).join('')}</ol>
  <button type="button" class="taxi clerk" data-ord="${esc(k)}|${i}">점원에게 보여주기 <span>크게 ›</span></button>
  ${(o.imgs||[]).length?`<details class="oim"><summary>주문 화면 사진 ${o.imgs.length}장 · 키오스크·배달앱에서 똑같이 고르기</summary><div class="oimgs">${o.imgs.map(oimg).join('')}</div></details>`:''}</div>`).join('')}</div>`}
function ordBig(k,i){const l=place(k),o=(l.orders||[])[+i];if(!o)return;
  big('你好，我要：\n'+o.zh+'\n'+(o.lines||[]).map(x=>x[0]).join('\n'),'',`${o.ko||o.zh}${o.price?' · '+o.price:''} — `+(o.lines||[]).map(x=>x[1]).filter(Boolean).join(' · '),o.imgs||[]);$('#bigZ').classList.add('ord')}
const kw=l=>l.q||(l.zh||l.ko||'').split(/ · |（|\(/)[0].trim();
const AM={walk:'walk',metro:'bus',bus:'bus',taxi:'car',ferry:'bus'},GM={walk:'walking',metro:'transit',bus:'transit',taxi:'driving',ferry:'transit'};
const navUrl=(l,m)=>T.maps==='amap'?`https://uri.amap.com/navigation?to=${(+l.lon).toFixed(6)},${(+l.lat).toFixed(6)},${encodeURIComponent(kw(l))}&mode=${AM[m]||'bus'}&coordinate=wgs84&callnative=1&src=traveler`
  :`https://www.google.com/maps/dir/?api=1&destination=${(+l.lat).toFixed(6)},${(+l.lon).toFixed(6)}&travelmode=${GM[m]||'transit'}`;
const findUrl=l=>T.maps==='amap'?`https://uri.amap.com/search?keyword=${encodeURIComponent(kw(l))}${T.amapCity?'&city='+T.amapCity:''}&view=map&callnative=1&src=traveler`
  :`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(kw(l)||l.ko)}`;
const mapName=()=>T.maps==='amap'?'가오더':'구글 지도';

/* ---------- 서버 ---------- */
function initSb(){try{if(window.supabase)sb=supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false,autoRefreshToken:false}})}catch(e){sb=null}}
async function rpc(fn,args){if(!sb)throw new Error('offline');const {data,error}=await sb.rpc(fn,args);if(error)throw error;return data}
function errMsg(e){const m=String(e&&(e.message||e)||'');if(m.includes('code_taken'))return'이미 쓰는 코드예요. 다른 코드를 정해 주세요.';if(m.includes('code_too_short'))return'코드는 6자 이상이어야 해요.';if(m.includes('too_large'))return'내용이 너무 커요.';if(m.includes('too_many'))return'저장 한도를 넘었어요.';if(m.includes('not_found'))return'여행을 찾지 못했어요. 코드를 확인해 주세요.';return'서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.'}
function syncTxt(m,on,off){const s=$('#sync');s.classList.toggle('on',!!on);s.querySelector('i').classList.toggle('offl',!!off);s.querySelector('span').textContent=m}
function cacheTrip(){lsSet('tr-cache',{code:CODE,id:TRIP,rev:REV,meta:T,plan:S,items:L})}
function applyTrip(d,keep){TRIP=d.id;REV=d.rev;T=d.meta||{};S=d.plan&&Array.isArray(d.plan.days)?d.plan:{days:[]};
  const nl={exp:[],diary:[],pack:[]};(d.items||[]).forEach(i=>{if(nl[i.kind])nl[i.kind].push({id:i.id,...i.data})});L=nl;
  if(!keep){D=pickToday();at=0;tab='todo'}else{if(D>=S.days.length)D=0;at=Math.min(at,Math.max(0,pts().length-1))}
  setupTrip();cacheTrip()}
function pickToday(){const t=new Date(),k=`${t.getMonth()+1}.${t.getDate()}`;const i=S.days.findIndex(x=>String(x.label||'').split(' ')[0]===k);return i>=0?i:0}
async function openTrip(code){const d=await rpc('travel_open',{p_code:code});if(!d)throw new Error('not_found');CODE=code;lsSet('tr-code',code);applyTrip(d,false);listen();online=true;syncTxt('함께 보는 중 · 자동 저장',true)}
let busy=0;
async function reload(){if(!CODE||moving||busy||dirtyP)return;try{const d=await rpc('travel_open',{p_code:CODE});if(!d)return;if(busy||dirtyP)return;applyTrip(d,true);online=true;syncTxt('함께 보는 중 · 자동 저장',true)}catch(e){online=false;syncTxt('오프라인 · 마지막 저장본을 보고 있어요',false,true)}}
async function guard(p){busy++;try{const r=await p;if(r!=null&&/^\d+$/.test(String(r))){const n=+r;if(n!==REV+1){setTimeout(reload,400)}REV=n}ping();online=true;syncTxt('함께 보는 중 · 자동 저장',true);cacheTrip();return true}
  catch(e){toast(errMsg(e));online=false;syncTxt('저장하지 못했어요 · 연결 확인',false,true);return false}finally{busy--}}
let saveT=null,savingP=false,dirtyP=false;
function save(){cacheTrip();dirtyP=true;clearTimeout(saveT);saveT=setTimeout(flushPlan,350)}
async function flushPlan(){if(savingP||!dirtyP)return;savingP=true;dirtyP=false;await guard(rpc('travel_save',{p_code:CODE,p_plan:S,p_meta:null}));savingP=false;if(dirtyP)flushPlan()}
async function saveMeta(){cacheTrip();return guard(rpc('travel_save',{p_code:CODE,p_plan:null,p_meta:T}))}
async function addI(k,o){o.ts=Date.now();o.by=ME||'';const id=k[0]+nid();L[k].push({id,...o});rr(k);const ok=await guard(rpc('travel_put_item',{p_code:CODE,p_id:id,p_kind:k,p_data:o}));if(!ok){L[k]=L[k].filter(i=>i.id!==id);rr(k)}return ok}
async function updI(k,id,p){const x=L[k].find(i=>i.id===id);if(!x)return;Object.assign(x,p);rr(k);const {id:_,...data}=x;return guard(rpc('travel_put_item',{p_code:CODE,p_id:id,p_kind:k,p_data:data}))}
async function delI(k,id){L[k]=L[k].filter(i=>i.id!==id);rr(k);return guard(rpc('travel_del_item',{p_code:CODE,p_id:id}))}
function listen(){try{if(chan)sb.removeChannel(chan);chan=sb.channel('travel-'+TRIP,{config:{broadcast:{self:false}}});chan.on('broadcast',{event:'chg'},()=>setTimeout(reload,250)).subscribe()}catch(e){chan=null}}
function ping(){try{chan&&chan.send({type:'broadcast',event:'chg',payload:{}})}catch(e){}}
setInterval(async()=>{if(document.hidden||!CODE||!sb||busy||moving)return;try{const r=await rpc('travel_rev',{p_code:CODE});if(r!=null&&+r!==REV)reload();if(!online){online=true;syncTxt('함께 보는 중 · 자동 저장',true)}}catch(e){online=false;syncTxt('오프라인 · 마지막 저장본을 보고 있어요',false,true)}},20000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&CODE)reload()});

/* ---------- 여행 설정 반영 ---------- */
function setupProj(){const c=T.center||(()=>{const p=Object.values(T.places||{})[0];return p?[p.lon,p.lat]:null})();if(c){LON0=+c[0];LAT0=+c[1];KX=111.32*Math.cos(LAT0*Math.PI/180)}}
function setupTrip(){
  setupProj();
  MODES={};for(const k in MODES0)MODES[k]={...MODES0[k],...((T.modes||{})[k]||{})};
  if(T.modes&&!T.modes.bus)delete MODES.bus;
  document.title=T.title||'Traveler';$('#tTitle').textContent=T.title||'여행';$('#tSub').textContent=T.sub||'';
  $('#lblCur').textContent=`${cname()} (${sym()})`;$('#exAmt').placeholder=`${sym()} 금액`;
  const how=T.how||{card:'카드',cash:'현금',app:'간편결제',tcard:'교통카드'};$('#exHow').innerHTML=Object.entries(how).map(([k,v])=>`<option value="${esc(k)}">${esc(v)}</option>`).join('');
  $('#cnInfo').hidden=!T.cn;
  const lm=document.querySelector('.herosky .lm');if(lm)lm.style.display=T.art==='shanghai'?'':'none';
  $('#siteUrl').textContent=location.origin+location.pathname;$('#codeShow').textContent=CODE||'';$('#myName').value=ME;$('#setTitle').value=T.title||'';$('#setSub').value=T.sub||'';
  const lname=(LANGS[T.lang]||['현지어'])[0];$('#bookT').textContent=`필수 ${lname}`;$('#bookHint').textContent=`스피커를 누르면 휴대폰의 ${lname} 음성으로 읽어줘요. 소리가 안 나면 무음 모드를 확인하세요.`;
  tilesOn=lsGet('tr-tiles-'+TRIP);if(tilesOn==null)tilesOn=T.art!=='shanghai';updTilesBtn();
  voice=null;pickVoice();addOpts();book();all();spots();quick();wallet();pack();dlog();fx();if(document.body.dataset.v==='wx')wx();
}
function quick(){const r=rate(),q=r>=1000?[1,5,10,20,50,100,200]:r>=60?[5,10,20,50,100,200,500]:r>=3?[10,20,50,100,200,300,500]:r>=.5?[100,300,500,1000,2000,5000,10000]:[10000,20000,50000,100000,200000,500000];
  $('#quick').innerHTML=q.map(v=>`<button type="button" data-amt="${v}">${esc(sym())}${v.toLocaleString('ko-KR')}</button>`).join('')}

/* ---------- 지도 ---------- */
const HP=[[121.40,31.02],[121.43,31.08],[121.45,31.13],[121.452,31.16],[121.462,31.175],[121.476,31.186],[121.492,31.197],[121.502,31.212],[121.503,31.226],[121.496,31.236],[121.495,31.245],[121.500,31.251],[121.511,31.2545],[121.526,31.252],[121.541,31.258],[121.554,31.272],[121.560,31.290],[121.554,31.312],[121.538,31.342],[121.512,31.372],[121.505,31.40]];
const SZ=[[121.495,31.246],[121.487,31.2445],[121.478,31.244],[121.470,31.2455],[121.462,31.241],[121.452,31.244],[121.444,31.247],[121.432,31.240],[121.420,31.236],[121.400,31.228],[121.38,31.225],[121.34,31.22],[121.28,31.21]];
const COAST=[[121.48,31.52],[121.60,31.42],[121.70,31.34],[121.80,31.26],[121.86,31.20],[121.89,31.12],[121.92,31.02],[121.95,30.85],[122.4,30.85],[122.4,31.52]];
const DIST=[['황푸',121.476,31.226],['푸둥',121.535,31.222],['징안',121.452,31.236],['쉬후이',121.437,31.193],['훙커우',121.488,31.264],['창닝',121.415,31.215]];
const PARKS=[[121.4745,31.2318,.42,.3],[121.552,31.216,.95,.7],[121.4175,31.2215,.32,.25],[121.4685,31.2168,.22,.16],[121.4835,31.1815,.65,.32]];
const pl=a=>a.map(q=>P(q[0],q[1]).map(v=>v.toFixed(3)).join(',')).join(' ');
let tilesOn=false,tileKey='';
function updTilesBtn(){$('#tilesBtn').textContent=tilesOn?(T.art==='shanghai'?'그림 지도':'단순 지도'):'실제 지도';$('#tilesBtn').setAttribute('aria-pressed',tilesOn);fig.classList.toggle('tiles',tilesOn);$('#attr').hidden=!tilesOn;if(!tilesOn){$('#tiles').innerHTML='';tileKey=''}}
function viewFor(list,minS){
  const W=fig.clientWidth||600,H=fig.clientHeight||420;
  let x0=Math.min(...list.map(p=>p[0])),x1=Math.max(...list.map(p=>p[0])),y0=Math.min(...list.map(p=>p[1])),y1=Math.max(...list.map(p=>p[1]));
  let w=Math.max(x1-x0,minS*U)*1.5,h=Math.max(y1-y0,minS*U)*1.7;const cx=(x0+x1)/2;
  if(w/h<W/H)w=h*W/H;else h=w*H/W;const cy=(y0+y1)/2+h*.08;
  return{x:cx-w/2,y:cy-h/2,w,h};
}
function targetView(){const ps=pts().map(pos);if(!ps.length){const al=Object.values(T.places||{}).map(l=>P(l.lon,l.lat));return viewFor(al.length?al:[[0,0]],al.length>1?1.6:4)}
  if(whole||ps.length<2)return viewFor(ps,1.6);const i=Math.min(at,ps.length-1),j=i<ps.length-1?i+1:i-1;return viewFor([ps[i],ps[j]],1.2)}
function setView(v){vb=v;px=v.w/(fig.clientWidth||600);svg.setAttribute('viewBox',`${v.x} ${v.y} ${v.w} ${v.h}`);drawTiles();drawBase();drawRoute();place_me(meXY,meBob)}
function camTo(v,ms,cb){const v0={...vb},my=anim,same=Math.abs(v.w-v0.w)/v0.w<.03&&Math.hypot(v.x+v.w/2-v0.x-v0.w/2,v.y+v.h/2-v0.y-v0.h/2)<v0.w*.02;
  if(reduce||ms<=0||same){setView(v);cb&&cb();return}
  const t0=performance.now(),r=v.h/v.w;
  const f=now=>{if(my!==anim)return;const t=Math.min(1,(now-t0)/ms),e=t<.5?2*t*t:1-(-2*t+2)**2/2;
    const w=Math.exp(Math.log(v0.w)+(Math.log(v.w)-Math.log(v0.w))*e),cx=v0.x+v0.w/2+(v.x+v.w/2-v0.x-v0.w/2)*e,cy=v0.y+v0.h/2+(v.y+v.h/2-v0.y-v0.h/2)*e;
    setView({x:cx-w/2,y:cy-w*r/2,w,h:w*r});if(t<1)requestAnimationFrame(f);else cb&&cb()};
  requestAnimationFrame(f)}
const lon2t=(lon,z)=>(lon+180)/360*2**z,lat2t=(lat,z)=>{const r=lat*Math.PI/180;return(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z};
const t2lon=(x,z)=>x/2**z*360-180,t2lat=(y,z)=>{const n=Math.PI-2*Math.PI*y/2**z;return 180/Math.PI*Math.atan(.5*(Math.exp(n)-Math.exp(-n)))};
function drawTiles(){if(!tilesOn)return;const dpr=Math.min(2,window.devicePixelRatio||1),mpp=px/dpr;
  let z=Math.round(Math.log2(156543.03*Math.cos(LAT0*Math.PI/180)/mpp));z=Math.max(3,Math.min(18,z));
  const [l0,a0]=unP(vb.x,vb.y),[l1,a1]=unP(vb.x+vb.w,vb.y+vb.h);
  const x0=Math.floor(lon2t(l0,z)),x1=Math.floor(lon2t(l1,z)),y0=Math.floor(lat2t(a0,z)),y1=Math.floor(lat2t(a1,z));
  if((x1-x0+1)*(y1-y0+1)>80)return;const key=[z,x0,x1,y0,y1].join('/');if(key===tileKey)return;tileKey=key;let g='';const n=2**z;
  const ov=px*1.5;
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){if(y<0||y>=n)continue;const xx=((x%n)+n)%n;const [ax,ay]=P(t2lon(x,z),t2lat(y,z)),[bx,by]=P(t2lon(x+1,z),t2lat(y+1,z));
    g+=`<image href="https://tile.openstreetmap.org/${z}/${xx}/${y}.png" x="${ax-ov/2}" y="${ay-ov/2}" width="${bx-ax+ov}" height="${by-ay+ov}" preserveAspectRatio="none"/>`}
  const [rx0,ry0]=P(t2lon(x0,z),t2lat(y0,z)),[rx1,ry1]=P(t2lon(x1+1,z),t2lat(y1+1,z));
  $('#tiles').innerHTML=`<g class="tiles"><rect x="${rx0}" y="${ry0}" width="${rx1-rx0}" height="${ry1-ry0}" fill="#f2efe9"/>${g}</g>`}
const cv=document.createElement('canvas').getContext('2d');const tw=t=>{cv.font='600 13px "Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif';return cv.measureText(t).width};
function drawBase(){
  const k=px;let g=`<defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--water)"/><stop offset="1" style="stop-color:var(--water2)"/></linearGradient><filter id="sh" x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-color="#06231f" flood-opacity=".3"/></filter><pattern id="dots" width="${16*k}" height="${16*k}" patternUnits="userSpaceOnUse"><circle cx="${8*k}" cy="${8*k}" r="${1.1*k}" class="dot"/></pattern></defs>`;
  if(!tilesOn){g+=`<rect x="${vb.x}" y="${vb.y}" width="${vb.w}" height="${vb.h}" fill="url(#dots)"/>`;
   if(T.art==='shanghai'){
    g+=PARKS.map(q=>{const c=P(q[0],q[1]);return`<ellipse class="park" cx="${c[0]}" cy="${c[1]}" rx="${Math.max(q[2]*U,5*k)}" ry="${Math.max(q[3]*U,4*k)}"/>`}).join('');
    const lk=P(120.975,31.13);
    g+=`<polygon class="sea" points="${pl(COAST)}" stroke-width="${3*k}"/><ellipse class="sea" cx="${lk[0]}" cy="${lk[1]}" rx="${4.5*U}" ry="${6*U}" stroke-width="${3*k}"/>`;
    const hw=Math.max(.42*U,10*k),sw=Math.max(.09*U,4.5*k);
    g+=`<polyline class="bank" points="${pl(HP)}" stroke-width="${hw+5*k}"/><polyline class="river" points="${pl(HP)}" stroke-width="${hw}"/><polyline class="bank" points="${pl(SZ)}" stroke-width="${sw+3*k}"/><polyline class="river" points="${pl(SZ)}" stroke-width="${sw}"/>`;
    if(vb.w<18*U)g+=DIST.map(d=>{const p=P(d[1],d[2]);return`<text class="dist" x="${p[0]}" y="${p[1]}" font-size="${20*k}" text-anchor="middle">${d[0]}</text>`}).join('');
    if(vb.w<25*U){const lj=P(121.5065,31.2385),bt=P(121.4965,31.2325);
      g+=`<g class="sky" transform="translate(${lj[0]} ${lj[1]}) scale(${k})" opacity=".9"><rect x="-30" y="-46" width="3" height="46" class="sk2"/><circle cx="-28.5" cy="-14" r="6.5" class="skr"/><circle cx="-28.5" cy="-36" r="4.5" class="skr"/><rect x="-29.3" y="-60" width="1.6" height="14" class="sk2"/><path d="M-12 0V-34l3-4 3 4V0Z" class="sk1"/><path d="M2 0V-52q3-6 6 0V0Z" class="sk2"/><path d="M4.5 -50h1v4h-1z" class="skw"/><path d="M14 0 Q13 -40 17 -76 Q20 -80 23 -76 Q27 -40 26 0Z" class="sk3"/><path d="M-36 0h68" class="skg"/></g><g transform="translate(${bt[0]} ${bt[1]}) scale(${k})"><path d="M-10 0h20l-4 5h-12z" class="boat"/><path d="M-1 0v-11l7 9z" class="sail"/></g>`}}}
  const nice=[.2,.5,1,2,5,10,20,50,100,200].find(v=>v*U/k>=70)||200,Lw=nice*U;
  const sx=vb.x+vb.w-16*k-Lw,sy=vb.y+26*k;
  g+=`<g class="scl"><rect x="${sx-6*k}" y="${sy-22*k}" width="${Lw+12*k}" height="${30*k}" rx="${6*k}" class="sbg"/><rect x="${sx}" y="${sy-3*k}" width="${Lw/2}" height="${6*k}" class="s1"/><rect x="${sx+Lw/2}" y="${sy-3*k}" width="${Lw/2}" height="${6*k}" stroke-width="${1.2*k}" class="s2"/><text x="${sx+Lw}" y="${sy-8*k}" text-anchor="end" font-size="${11*k}">${nice} km</text></g>`;
  $('#base').innerHTML=g;
}
function drawRoute(){
  const ps=pts(),k=px;let r='',m='',lb='';
  for(let i=0;i<ps.length-1;i++){const a=pos(ps[i]),b=pos(ps[i+1]),c=ctrlPt(a,b),done=i<at,d=`M${a} Q${c} ${b}`;
    r+=done?`<path class="glow" d="${d}" stroke-width="${12*k}"/><path class="leg" d="${d}" stroke-width="${4.5*k}"/>`:`<path class="leg todo" d="${d}" stroke-width="${3*k}" stroke-dasharray="${1*k} ${8*k}"/>`}
  const off=S.days[D]&&S.days[D].fromHotel&&prevStay()?0:1,groups=[];
  ps.forEach((p,i)=>{let g=groups.find(g=>g.pid===p.pid);if(!g)groups.push(g={pid:p.pid,idx:[]});g.idx.push(i)});
  const boxes=groups.map(g=>{const[x,y]=pos(ps[g.idx[0]]);return[x-15*k,y-15*k,x+15*k,y+15*k]}),mepos=ps.length?pos(ps[Math.min(at,ps.length-1)]):null;if(mepos)boxes.push([mepos[0]-22*k,mepos[1]-64*k,mepos[0]+22*k,mepos[1]-8*k]);const hit=b=>boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]);
  const inV=c=>c[0]>vb.x+4*k&&c[2]<vb.x+vb.w-4*k&&c[1]>vb.y+4*k&&c[3]<vb.y+vb.h-4*k;
  groups.forEach(g=>{const [x,y]=pos(ps[g.idx[0]]),l=place(g.pid),cur=g.idx.includes(at),done=g.idx.some(i=>i<=at);
    const nums=[...new Set(g.idx.map(i=>ps[i].start||ps[i].end?'H':String(i+off)))].join('·'),txt=l.ko+(l.fav?FAV:''),wp=tw(txt)+22,w=wp*k,hh=24*k;
    const cand=[[18,0],[-18,0],[0,28],[0,-28],[18,-24],[18,24],[-18,-24],[-18,24],[18,-46],[18,46],[-18,46],[-18,-46],[0,54],[0,-54],[18,70],[-18,70],[18,-70],[-18,-70],[0,80],[0,-80]].map(([dx,dy])=>{const x0=dx>0?x+dx*k:dx<0?x+dx*k-w:x-w/2,y0=y+dy*k-hh/2;return[x0,y0,x0+w,y0+hh]});
    const ov=c=>boxes.reduce((s,o)=>s+Math.max(0,Math.min(c[2],o[2])-Math.max(c[0],o[0]))*Math.max(0,Math.min(c[3],o[3])-Math.max(c[1],o[1])),0);
    const b=cand.find(c=>inV(c)&&!hit(c))||cand.filter(inV).sort((p,q)=>ov(p)-ov(q))[0]||cand[0];boxes.push(b);
    const rr=nums.length>2?17:13;
    m+=`<g transform="translate(${x} ${y}) scale(${k})" class="mk${done?' done':''}${cur?' cur':''}${isHotel(g.pid)?' home':''}">${cur?'<circle class="ring" r="20"/>':''}<rect class="shd" x="${-rr}" y="-11.5" width="${rr*2}" height="26" rx="13"/><rect x="${-rr}" y="-13" width="${rr*2}" height="26" rx="13"/><text class="num" font-size="${nums.length>2?10.5:12.5}">${nums}</text></g>`;
    lb+=`<g transform="translate(${b[0]} ${b[1]}) scale(${k})" class="pill${cur?' cur':''}"><rect class="shd" y="1.5" width="${wp}" height="24" rx="12"/><rect width="${wp}" height="24" rx="12"/><text x="11" y="16.5" font-size="13">${esc(txt)}</text></g>`});
  $('#route').innerHTML=r;$('#marks').innerHTML=m+lb;
}
function place_me(xy,bob=0){meXY=xy;meBob=bob;$('#me').setAttribute('transform',`translate(${xy[0]} ${xy[1]}) scale(${px})`);$('#meIn').setAttribute('transform',`translate(0 ${-bob-10})`);$('#meBody').setAttribute('transform',`scale(${face} 1)`)}
function renderMap(){const ps=pts();$('#me').style.display=ps.length?'':'none';meXY=ps.length?pos(ps[Math.min(at,ps.length-1)]):[0,0];meBob=0;setView(targetView());$('#heart').style.display=moving?'none':'';{const dn=$('#daynote'),nt=(S.days[D]||{}).note||'';dn.innerHTML=nt?`<span class="dt">${esc(nt)}</span>`:'';dn.classList.remove('open');requestAnimationFrame(()=>{const t=dn.firstChild;dn.classList.toggle('long',!!t&&t.scrollHeight>t.clientHeight+2)})}prog()}
$('#daynote').addEventListener('click',e=>{const dn=e.currentTarget;if(dn.classList.contains('long'))dn.classList.toggle('open')});
function prog(){const ps=pts();$('#prog').innerHTML=ps.map((p,i)=>`<button type="button" data-jump="${i}" class="${i<at?'d':''}${i===at?' c':''}" aria-label="${esc(place(p.pid).ko)}"><i></i><span>${esc(p.start?'출발':p.end?'숙소':place(p.pid).ko)}</span></button>`).join('')}

/* ---------- 장소 카드 ---------- */
function phRow(p){return`<div class="ph"><span class="c zh">${esc(p[0])}</span><span class="p">${esc(p[1]||'')}</span><span class="m">${esc(p[2]||'')}</span><span class="acts"><button type="button" data-say="${esc(p[0])}" aria-label="현지어로 듣기">${SPK}</button><button type="button" data-z="${esc(p[0])}" data-p="${esc(p[1]||'')}" data-m="${esc(p[2]||'')}">크게</button></span></div>`}
const takeMe=()=>T.takeMe||[(LANGS[T.lang]||LANGS['en-US'])[1],(LANGS[T.lang]||LANGS['en-US'])[2]];
function card(){
  const ps=pts(),el=$('#card');
  if(!ps.length){el.innerHTML='<div class="k">빈 날</div><h2>아직 일정이 없어요</h2><p>일정 탭에서 장소를 추가하면 캐릭터가 그 동선대로 걸어가요.</p>';return}
  const p=ps[at],l=place(p.pid),prev=ps[at-1],md=MODES[p.mode||'walk']||MODES.walk,lname=(LANGS[T.lang]||['현지어'])[0];
  let head=p.start?`출발 · 숙소`:p.end?`오늘의 마무리 · 숙소`+(p.time?` · ${esc(p.time)}`:''):(at===0?`첫 장소`:`도착!`)+(p.time?` · ${esc(p.time)}`:'');
  let how='';
  if(prev&&!p.start){const d=km(pos(prev),pos(p)),mins=Math.round(d*1.3/md.v*60+md.add);
    how=`<h3 class="sub">${esc(place(prev.pid).ko)}에서 ${esc(md.ko)}로</h3><p>직선 ${d.toFixed(1)}km · 대략 ${mins}분 예상</p><p>${esc(md.how)}</p>`}
  how+=l.how?`<h3 class="sub">이 장소 가는 길</h3><p>${esc(l.how)}</p>`:'';
  how+=`<div class="tip">${mapName()} 길찾기를 누르면 현재 위치에서 이곳까지 ${esc(md.ko)} 경로가 열려요. 정확한 입구는 ${mapName()} 검색 결과로 확인하세요.</div>`;
  const tip200=T.payRule?`<div class="tip">알리페이·위챗은 건당 ${T.payRule}${esc(cname())} 이하면 수수료 없음, 넘으면 3%. 큰 금액은 나눠 내거나 실물 카드.</div>`:'';
  const phs=(l.ph||[]).map(phRow).join('')+((T.common||[]).length?`<h3 class="sub">어디서나</h3>`+(T.common||[]).map(phRow).join(''):'');
  const panes={
    todo:(l.todo&&l.todo.length?`<ul>${l.todo.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'<p class="sample">아직 적어둔 할 일이 없어요. 아래 "이 장소 정보 수정"에서 넣을 수 있어요.</p>')+(l.tip?`<div class="tip">${esc(l.tip)}</div>`:'')+ordHtml(p.pid,l),
    zh:phs||'<p class="sample">이 장소용 표현이 없어요. 아래 "이 장소 정보 수정"에서 넣을 수 있어요.</p>',
    how,
    memo:`<div class="dform"><textarea id="dText" placeholder="여기서 어땠는지 한 줄 남겨요"></textarea><div class="row2"><label class="file"><input type="file" id="dFile" accept="image/*"><span id="dFileT">사진 고르기</span></label><button class="btn go" type="button" id="dSave">기록 남기기</button></div></div><div class="dlog" id="dList"></div>`,
    pay:`<p>${esc(l.pay||'결제 메모가 없어요.')}</p>${tip200}`+(T.payph||[]).map(phRow).join('')};
  const local=l.zh&&l.zh!==l.ko;
  el.innerHTML=`<div class="k">${head}</div><h2>${nm(l)}</h2>${l.cat&&PCAT[l.cat]&&!l.stay?`<div class="catl">${esc(PCAT[l.cat])}${l.area?' · '+esc(l.area):''}</div>`:''}${local?`<div class="zhrow"><span class="zh big">${esc(l.zh)}</span><button class="ib" type="button" data-say="${esc(kw(l))}" aria-label="장소 이름 ${esc(lname)}로 듣기">${SPK}</button></div>`:''}${l.addr?`<div class="addr zh">${esc(l.addr)}</div>`:''}
  ${p.memo?`<div class="memo">${esc(p.memo)}</div>`:''}
  ${(local||l.addr)&&!l.orders?`<button class="taxi" type="button" data-big="${esc(p.pid)}">${esc(T.driverBtn||'기사님께 보여주기')} <span>크게 ›</span></button>`:''}
  <div class="tools"><a class="amap" href="${navUrl(l,p.mode)}" target="_blank" rel="noopener">${mapName()} 길찾기</a><a href="${findUrl(l)}" target="_blank" rel="noopener">${mapName()}에서 검색</a><button type="button" data-copy="${esc(((l.zh||l.ko).split(' · ')[0])+(l.addr?' '+l.addr:''))}">주소·이름 복사</button>${local?`<button type="button" data-say="${esc(takeMe()[0].replace(/[:：]\s*$/,'')+kw(l))}">${SPK} 목적지 말하기</button>`:''}</div>
  <div class="tabs" role="tablist">${[['todo','할 것'],['zh',lname.replace(/\(.*\)/,'')],['how','가는 법'],['pay','결제'],['memo','기록']].map(t=>`<button role="tab" type="button" data-tab="${t[0]}" aria-selected="${tab===t[0]}">${esc(t[1])}</button>`).join('')}</div>
  <div class="pane">${panes[tab]}</div>
  <button class="editp" type="button" data-edit="${esc(p.pid)}">이 장소 정보 수정</button>`;
  if(tab==='memo')memoList();
}
function btns(){const n=pts().length;$('#prev').disabled=moving||at<=0;$('#next').disabled=moving||at>=n-1;$('#nextT').textContent=at>=n-1&&n?'오늘 일정 끝':'다음 장소';$('#auto').textContent=auto?'멈춤':'자동 재생'}
function go(dir=1){
  const ps=pts(),to=at+dir;if(moving||to<0||to>ps.length-1){if(dir>0){auto=false;btns()}return}
  moving=true;btns();const my=++anim,i0=Math.min(at,to);
  const a=pos(ps[i0]),b=pos(ps[i0+1]),c=ctrlPt(a,b),md=MODES[ps[i0+1].mode||'walk']||MODES.walk;
  face=((dir>0?b[0]-a[0]:a[0]-b[0])<0)?-1:1;
  $('#badgeT').textContent=md.ko;$('#badge').style.display='';$('#heart').style.display='none';
  const dur=reduce?1:Math.min(5200,1500+km(a,b)*240)/+$('#speed').value*(dir<0?.7:1);
  $('#card').innerHTML=`<div class="k">${dir>0?'이동 중':'되돌아가는 중'} · ${esc(md.ko)}</div><h2>${esc(place(ps[to].pid).ko)}(으)로 ${dir>0?'가는 중':'돌아가는 중'}</h2><p>${esc(md.how)}</p>`;
  let t0;const step=now=>{if(my!==anim)return;t0=t0||now;let t=Math.min(1,(now-t0)/dur);const e=t<.5?2*t*t:1-(-2*t+2)**2/2;
    place_me(bez(a,c,b,dir>0?e:1-e),Math.abs(Math.sin(t*dur/90))*2.5);
    if(t<1)requestAnimationFrame(step);else{at=to;moving=false;meBob=0;$('#badge').style.display='none';$('#heart').style.display='';tab='todo';drawRoute();prog();card();btns();camTo(targetView(),750,()=>{if(auto&&dir>0)setTimeout(()=>{if(auto)go()},2400)})}};
  camTo(whole?targetView():viewFor([a,b],1.2),650,()=>requestAnimationFrame(step));
}

/* ---------- 일정 편집 ---------- */
const modeOpts=(sel,suffix='')=>Object.entries(MODES).map(([k,v])=>`<option value="${k}"${sel===k?' selected':''}>${esc(v.ko)}${suffix}</option>`).join('');
function list(){
  const d=S.days[D];if(!d){$('#rows').innerHTML='';return}
  const off=d.fromHotel&&prevStay()?1:0,er=$('#endRow');
  $('#startRow').innerHTML=d.fromHotel&&prevStay()?`출발 · <b>${esc(place(prevStay()).ko)}</b> (전날 묵은 숙소)`:'';
  if(lastDay()){er.className='endrow last';er.textContent='마지막 날이라 숙소로 돌아가지 않아요.'}
  else{if(!$('#stay')){er.innerHTML='<b>오늘 밤 숙소</b><select id="stay" aria-label="오늘 밤 숙소"></select><input type="time" id="backTime" aria-label="숙소 도착 시간"><select id="backMode" aria-label="숙소까지 이동 수단"></select>'}
    er.className='endrow';const hs=hotelIds();
    $('#stay').innerHTML=hs.map(k=>`<option value="${esc(k)}">${esc(place(k).ko)}</option>`).join('')+`<option value="">${hs.length?'숙소로 안 돌아감':'숙소 없음 — 장소 추가 때 "숙소" 체크'}</option>`;$('#stay').value=d.stay||'';
    $('#backTime').value=d.backTime||'';$('#backMode').innerHTML=modeOpts(d.backMode||'taxi','로')}
  $('#fromHotel').checked=!!d.fromHotel;$('#planT').textContent=`일정 편집 · ${d.label}`;
  $('#rows').innerHTML=(d.stops||[]).map((p,i)=>{const l=place(p.pid);return`<li class="row"><span class="n">${i+1}</span><input class="t" type="time" value="${esc(p.time)}" data-i="${i}" data-f="time" aria-label="시간"><button type="button" class="nm" data-jump="${i+off}"><b>${nm(l)}</b><span class="zh">${esc(l.zh&&l.zh!==l.ko?l.zh:'')}</span></button><select data-i="${i}" data-f="mode" aria-label="이동 수단">${modeOpts(p.mode)}</select><span class="act"><button type="button" data-mv="-1" data-i="${i}" aria-label="위로">↑</button><button type="button" data-mv="1" data-i="${i}" aria-label="아래로">↓</button><button type="button" data-del="${i}" aria-label="삭제">×</button></span></li>`}).join('')||'<li class="row"><span></span><span>장소가 없어요. 아래에서 추가해 보세요.</span></li>';
}
function addOpts(){
  const ent=Object.entries(T.places||{}).sort((a,b)=>String(a[1].ko).localeCompare(String(b[1].ko),'ko'));
  const grp={};ent.forEach(([k,v])=>{const c=v.stay?'stay':(PCAT[v.cat]?v.cat:'etc'),g=c==='stay'||c==='etc'?PCAT[c]:PCAT[c]+(v.area?' · '+v.area:'');(grp[g]=grp[g]||{o:CORD.indexOf(c)*100+AORD.indexOf(v.area||''),l:[]}).l.push([k,v])});
  const og=Object.entries(grp).sort((a,b)=>a[1].o-b[1].o).map(([g,x])=>`<optgroup label="${esc(g)}">${x.l.map(([k,v])=>`<option value="${esc(k)}">${esc(v.ko)}${v.fav?FAV:''}</option>`).join('')}</optgroup>`).join('');
  $('#addSel').innerHTML=og+`<option value="__new">+ 새 장소 찾아서 추가</option>`;
  if(!ent.length){$('#addSel').value='__new';$('#add').classList.add('isnew')}
  $('#addMode').innerHTML=modeOpts('metro');
}
function days(){$('#days').innerHTML=S.days.map((d,i)=>{const [dt,wd]=String(d.label).split(' ');return`<button type="button" role="tab" data-day="${i}" aria-pressed="${i===D}"><b>${esc(dt)}</b><small>${esc(wd||'')} · ${(d.stops||[]).length}곳</small></button>`}).join('')}
function stop(){anim++;moving=false;auto=false;$('#badge').style.display='none'}
function all(){days();list();renderMap();card();btns();dlog()}
function edited(){stop();save();days();spots();at=Math.min(at,Math.max(0,pts().length-1));list();renderMap();card();btns()}
function addStop(pid){const d=S.days[D];d.stops=d.stops||[];d.stops.push({pid,time:$('#addTime').value,mode:$('#addMode').value,memo:''});d.stops.sort((a,b)=>(a.time||'').localeCompare(b.time||''));edited()}
async function newPlace(o){const id='p'+nid();T.places=T.places||{};T.places[id]=o;if(!T.center){T.center=[o.lon,o.lat];setupProj()}addOpts();const ok=await saveMeta();if(!ok){delete T.places[id];addOpts();return null}return id}
let srchRes=[];
async function search(){const q=$('#newKo').value.trim();if(!q){$('#newKo').focus();return}
  $('#srchL').innerHTML='<li class="sample">찾는 중…</li>';
  const c=T.center,vbx=c?`&viewbox=${+c[0]-1.2},${+c[1]+1.2},${+c[0]+1.2},${+c[1]-1.2}`:'';
  try{const r=await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&namedetails=1&accept-language=ko&q=${encodeURIComponent(q)}${vbx}`,{headers:{'Accept':'application/json'}});srchRes=await r.json()}catch(e){srchRes=[]}
  if(!Array.isArray(srchRes))srchRes=[];
  $('#srchL').innerHTML=srchRes.map((x,i)=>`<li><button type="button" data-res="${i}"><b>${esc((x.namedetails&&(x.namedetails['name:ko']||x.namedetails.name))||x.name||q)}</b><small>${esc(x.display_name)}</small></button></li>`).join('')||'<li class="sample">결과가 없어요. 현지어·영어 이름으로 찾거나, 아래 "지도에서 직접 위치 찍기"를 써 보세요.</li>'}
async function pickRes(i){const x=srchRes[i];if(!x)return;const nd=x.namedetails||{},typed=$('#newKo').value.trim();
  const o={ko:nd['name:ko']||typed||x.name,zh:nd.name||x.name||'',addr:String(x.display_name||'').split(',').slice(0,3).join(','),lon:+x.lon,lat:+x.lat,todo:[],ph:[],stay:$('#newStay').checked};
  const id=await newPlace(o);if(!id)return;$('#srchL').innerHTML='';$('#newKo').value='';$('#newStay').checked=false;
  if(o.stay&&!lastDay()&&!S.days[D].stay)S.days[D].stay=id;addStop(id);toast(`'${o.ko}'를 추가했어요`)}


/* ---------- 장소 목록 ---------- */
const SPT=[['sight','관광지'],['food','맛집'],['cafe','카페'],['shop','쇼핑']];
let spCat='sight',spArea='',spFav=false;
const aIdx=a=>{const i=AORD.indexOf(a);return i<0?99:i};
function areas(){return [...new Set(Object.values(T.places||{}).map(l=>l.area).filter(Boolean))].sort((a,b)=>aIdx(a)-aIdx(b)||a.localeCompare(b,'ko'))}
function spots(){if(!$('#spList'))return;const all=Object.entries(T.places||{}).filter(([k,l])=>!l.stay&&l.cat!=='move'),q=$('#spQ').value.trim().toLowerCase();
  const inCat=c=>all.filter(([k,l])=>(l.cat||'')===c||(c==='sight'&&!PCAT[l.cat]));
  $('#spTabs').innerHTML=SPT.map(([c,n])=>`<button type="button" role="tab" data-spc="${c}" aria-selected="${c===spCat}">${n}<small>${inCat(c).length}곳</small></button>`).join('');
  let L=inCat(spCat);const ar=[...new Set(L.map(([k,l])=>l.area||'기타'))].sort((a,b)=>{const ia=AORD.indexOf(a),ib=AORD.indexOf(b);return (ia<0?99:ia)-(ib<0?99:ib)||a.localeCompare(b,'ko')});
  if(spArea&&!ar.includes(spArea))spArea='';
  const favN=all.filter(([k,l])=>l.fav).length;
  $('#spArea').innerHTML=(favN?`<button type="button" class="favc" data-spf="1" aria-pressed="${spFav}">❤️ 와이프 픽 <small>${favN}</small></button>`:'')+[['','전체 지역']].concat(ar.map(a=>[a,a])).map(([v,n])=>`<button type="button" data-spa="${esc(v)}" aria-pressed="${!spFav&&v===spArea}">${esc(n)}${v?` <small>${L.filter(([k,l])=>(l.area||'기타')===v).length}</small>`:''}</button>`).join('');
  if(spArea)L=L.filter(([k,l])=>(l.area||'기타')===spArea);
  if(spFav)L=all.filter(([k,l])=>l.fav);
  if(q)L=all.filter(([k,l])=>[l.ko,l.zh,l.area,(l.todo||[]).join(' '),l.tip].join(' ').toLowerCase().includes(q));
  L.sort((a,b)=>{const ia=AORD.indexOf(a[1].area||''),ib=AORD.indexOf(b[1].area||'');return (ia<0?99:ia)-(ib<0?99:ib)||String(a[1].ko).localeCompare(String(b[1].ko),'ko')});
  const dd=$('#spDay'),cur=dd.value;dd.innerHTML=S.days.map((d,i)=>`<option value="${i}">${esc(d.label)}</option>`).join('');dd.value=cur!==''&&S.days[cur]?cur:String(D);
  const used={};S.days.forEach(d=>(d.stops||[]).forEach(s=>{(used[s.pid]=used[s.pid]||[]).push(String(d.label).split(' ')[0])}));
  $('#spN').textContent=q?`찾은 장소 ${L.length}곳`:spFav?`와이프 픽 ${L.length}곳`:`${L.length}곳`;
  $('#spTabs').classList.toggle('dim',spFav&&!q);
  $('#spList').innerHTML=L.map(([k,l])=>{const local=l.zh&&l.zh!==l.ko;return`<article class="sp">
    <div class="catl">${esc(PCAT[l.cat]||'기타')}${l.area?' · '+esc(l.area):''}</div>
    <h3>${nm(l)}</h3>${local?`<div class="zr"><span class="zh">${esc(l.zh)}</span><button class="ib" type="button" data-say="${esc(kw(l))}" aria-label="현지어로 듣기">${SPK}</button></div>`:''}
    ${used[k]?`<div class="in">일정에 있음 · ${esc([...new Set(used[k])].join(', '))}</div>`:''}
    ${(l.todo||[]).length?`<ul>${l.todo.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}
    ${l.tip?`<div class="tp">${esc(l.tip)}</div>`:''}${ordHtml(k,l)}
    <div class="acts2"><button type="button" class="add" data-spadd="${esc(k)}">+ 일정에 추가</button><a href="${findUrl(l)}" target="_blank" rel="noopener">${mapName()}</a>${l.orders?`<button type="button" data-ord="${esc(k)}|0">점원에게</button>`:`<button type="button" data-big="${esc(k)}">기사님께</button>`}<button type="button" data-edit="${esc(k)}">수정</button></div></article>`}).join('')||'<p class="sample">해당하는 장소가 없어요. 일정 탭의 "+ 새 장소 찾아서 추가"로 넣을 수 있어요.</p>';
  const pc=$('#spArea [aria-pressed=true]');if(pc&&spArea)pc.scrollIntoView({block:'nearest',inline:'center'})}
function spAdd(pid){const i=+$('#spDay').value||0,d=S.days[i],l=place(pid);if(!d)return;d.stops=d.stops||[];d.stops.push({pid,time:'',mode:l.m||'metro',memo:''});d.stops.sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'));
  if(i===D)edited();else{save();days();spots()}toast(`${d.label} 일정에 넣었어요`)}
$('#spQ').addEventListener('input',spots);


/* ---------- 날씨 (Open-Meteo, 키 없이 사용) ---------- */
const WXC={0:['☀️','맑음'],1:['🌤️','대체로 맑음'],2:['⛅','구름 조금'],3:['☁️','흐림'],45:['🌫️','안개'],48:['🌫️','짙은 안개'],51:['🌦️','약한 이슬비'],53:['🌦️','이슬비'],55:['🌧️','이슬비'],56:['🌧️','어는 이슬비'],57:['🌧️','어는 이슬비'],61:['🌦️','약한 비'],63:['🌧️','비'],65:['🌧️','강한 비'],66:['🌧️','어는 비'],67:['🌧️','어는 비'],71:['🌨️','약한 눈'],73:['🌨️','눈'],75:['❄️','많은 눈'],77:['🌨️','싸락눈'],80:['🌦️','소나기'],81:['🌧️','소나기'],82:['⛈️','강한 소나기'],85:['🌨️','눈 소나기'],86:['❄️','눈 소나기'],95:['⛈️','뇌우'],96:['⛈️','뇌우·우박'],99:['⛈️','뇌우·우박']};
const wxc=c=>WXC[c]||['🌡️','—'],ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function tripStart(){if(T.dates&&T.dates.start)return T.dates.start;const m=String(T.sub||'').match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/);return m?`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`:''}
function tripDays(){const s=tripStart();if(!s)return[];const b=new Date(s+'T12:00:00');return S.days.map((d,i)=>{const x=new Date(b);x.setDate(b.getDate()+i);return{i,label:d.label,date:ymd(x)}})}
let WX=null,wxBusy=false;
async function wxLoad(force){const c=T.center;if(!c)return;const key='tr-wx-'+TRIP,ck=lsGet(key);if(ck&&!WX)WX=ck;
  if(!force&&WX&&Date.now()-WX.at<20*60e3)return;if(wxBusy)return;wxBusy=true;
  const [lon,lat]=c,days=tripDays();
  try{const u=`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_min,precipitation_probability_max,precipitation_sum,sunset&hourly=precipitation_probability,precipitation,weather_code&timezone=auto&forecast_days=16`;
    const j=await (await fetch(u)).json();if(!j||!j.daily)throw 0;const D0={};j.daily.time.forEach((t,k)=>D0[t]={c:j.daily.weather_code[k],hi:j.daily.temperature_2m_max[k],lo:j.daily.temperature_2m_min[k],flo:j.daily.apparent_temperature_min[k],pp:j.daily.precipitation_probability_max[k],mm:j.daily.precipitation_sum[k],ss:j.daily.sunset[k]});
    const H0={};if(j.hourly&&j.hourly.time)j.hourly.time.forEach((t,k)=>{const d=t.slice(0,10),hr=+t.slice(11,13);(H0[d]=H0[d]||[])[hr]={p:j.hourly.precipitation_probability[k],mm:j.hourly.precipitation[k],c:j.hourly.weather_code[k]}});
    let past=null;const miss=days.filter(d=>!D0[d.date]);
    if(miss.length){try{const sh=t=>{const x=new Date(t+'T12:00:00');x.setFullYear(x.getFullYear()-1);return ymd(x)},s0=sh(miss[0].date),s1=sh(miss[miss.length-1].date);
      const p=await (await fetch(`https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${s0}&end_date=${s1}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`)).json();
      if(p&&p.daily){past={};p.daily.time.forEach((t,k)=>past[t]={c:p.daily.weather_code[k],hi:p.daily.temperature_2m_max[k],lo:p.daily.temperature_2m_min[k],mm:p.daily.precipitation_sum[k]})}}catch(e){}}
    WX={at:Date.now(),tz:j.timezone,cur:j.current,daily:D0,hourly:H0,past};lsSet(key,WX)}catch(e){}
  wxBusy=false}
const r0=v=>v==null||isNaN(v)?'–':Math.round(v);
function rainWin(date){const h=(WX.hourly||{})[date];if(!h)return'';const wet=h.map(x=>!!x&&(x.p>=40||x.mm>=0.2));const rs=[];let a=-1;
  for(let i=0;i<=24;i++){if(wet[i]&&a<0)a=i;if(!wet[i]&&a>=0){rs.push([a,i]);a=-1}}
  if(!rs.length)return'';const snow=h.some((x,i)=>x&&wet[i]&&[71,73,75,77,85,86].includes(x.c));
  const mx=i=>Math.max(...h.slice(rs[i][0],rs[i][1]).map(x=>x?x.p||0:0));
  return`${snow?'❄️ 눈':'🕒 비'} 예상 `+rs.map((r,i)=>(r[1]-r[0]>=23?'하루 종일':`${r[0]}~${r[1]}시`)+` (최대 ${mx(i)}%)`).join(', ')}
function wxTips(d){const t=[];if(d.pp>=50||d.mm>=1)t.push('☂️ 우산 챙기기');else if(d.pp>=30)t.push('☂️ 작은 우산 있으면 안심');
  if(d.lo!=null&&d.lo<=0)t.push('🧤 영하 — 패딩·장갑·목도리');else if(d.lo!=null&&d.lo<=4)t.push('🧣 쌀쌀 — 두꺼운 외투·목도리');
  if(d.flo!=null&&d.lo!=null&&d.lo-d.flo>=5)t.push('💨 바람이 차서 더 춥게 느껴져요');return t}
async function wx(force){const el=$('#wxNow');if(!el)return;wxPaint();await wxLoad(force);wxPaint()}
function wxPaint(){const el=$('#wxNow');if(!el)return;const city=T.city||'여행지',days=tripDays();
  if(!WX){el.innerHTML=`<p class="sample">${wxBusy?'날씨를 불러오는 중…':'날씨를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침을 눌러 주세요.'}</p>`;$('#wxDays').innerHTML='';$('#wxSrc').textContent='';return}
  const c=WX.cur||{},w=wxc(c.weather_code),upd=new Date(WX.at),old=Date.now()-WX.at>3*3600e3;
  el.innerHTML=`<div class="wxbig"><span class="ic">${w[0]}</span><div><div class="k">지금 ${esc(city)}</div><b>${r0(c.temperature_2m)}°</b><span class="ds">${esc(w[1])}</span></div></div>
   <dl class="wxm"><div><dt>체감</dt><dd>${r0(c.apparent_temperature)}°</dd></div><div><dt>습도</dt><dd>${r0(c.relative_humidity_2m)}%</dd></div><div><dt>바람</dt><dd>${r0(c.wind_speed_10m)}km/h</dd></div></dl>
   <small class="${old?'old':''}">${upd.getMonth()+1}/${upd.getDate()} ${upd.getHours()}:${String(upd.getMinutes()).padStart(2,'0')} 기준${old?' · 오래된 정보예요, 새로고침을 눌러 주세요':''}</small>`;
  const today=ymd(new Date(new Date().toLocaleString('en-US',{timeZone:WX.tz||'UTC'})));
  let anyPast=false;const rows=days.map(x=>{let d=WX.daily[x.date],est=false;if(!d&&WX.past){const p=new Date(x.date+'T12:00:00');p.setFullYear(p.getFullYear()-1);d=WX.past[ymd(p)];est=!!d;anyPast=anyPast||est}
    const st=(S.days[x.i].stops||[]).map(s=>place(s.pid)).filter(l=>!l.stay&&l.cat!=='move').slice(0,3).map(l=>l.ko.split(' (')[0]).join(' · ');
    if(!d)return`<li class="wxd"><span class="dl">${esc(x.label)}</span><span class="ic">·</span><span class="na">아직 예보 전이에요</span></li>`;
    const w=wxc(d.c),tips=est?[]:wxTips(d);
    return`<li class="wxd${x.date===today?' now':''}${est?' est':''}"><span class="dl">${esc(x.label)}${x.date===today?' <i>오늘</i>':''}</span><span class="ic">${w[0]}</span>
     <span class="tm"><b>${r0(d.hi)}°</b> / ${r0(d.lo)}°</span><span class="ds">${esc(w[1])}${est?' <em>작년 이날</em>':d.pp!=null?` · 강수 ${r0(d.pp)}%`:''}</span>
     ${!est&&rainWin(x.date)?`<span class="rw">${esc(rainWin(x.date))}</span>`:''}${st?`<span class="sts">${esc(st)}</span>`:''}${tips.length?`<span class="tps">${tips.map(esc).join(' &nbsp;')}</span>`:''}</li>`}).join('');
  $('#wxDays').innerHTML=rows||'<li class="sample">여행 날짜를 찾지 못했어요.</li>';
  const ds=days.map(x=>WX.daily[x.date]).filter(Boolean),lo=Math.min(...ds.map(d=>d.lo)),hi=Math.max(...ds.map(d=>d.hi)),rain=ds.filter(d=>d.pp>=50).length;
  $('#wxPack').innerHTML=ds.length?`<b>옷차림 한 줄 정리</b> 여행 기간 ${r0(lo)}°~${r0(hi)}°${rain?` · 비 올 확률 높은 날 ${rain}일`:''}. ${lo<=2?'패딩이나 두꺼운 코트, 히트텍, 장갑·목도리를 챙기세요.':lo<=7?'코트나 경량 패딩에 니트를 겹쳐 입으세요.':'얇은 겉옷을 겹쳐 입으면 충분해요.'} 황푸강 바람이 세서 야경 볼 땐 더 춥게 느껴져요.`:'';
  $('#wxSrc').textContent=`예보: Open-Meteo${anyPast?' · "작년 이날"은 아직 예보가 없는 날의 지난해 기록이에요':''} · 날짜가 가까워질수록 정확해져요.`}
$('#wxR')&&($('#wxR').onclick=()=>wx(true));

/* ---------- 장소 정보 수정 ---------- */
let editId=null;
function openEdit(id){const l=place(id);editId=id;$('#pKo').value=l.ko||'';$('#pZh').value=l.zh||'';$('#pAddr').value=l.addr||'';$('#pTodo').value=(l.todo||[]).join('\n');$('#pHow').value=l.how||'';$('#pPay').value=l.pay||'';$('#pTip').value=l.tip||'';
  $('#pPh').value=(l.ph||[]).map(p=>p.filter(Boolean).join(' | ')).join('\n');$('#pStay').checked=!!l.stay;$('#pFav').checked=!!l.fav;$('#pCat').value=PCAT[l.cat]&&l.cat!=='stay'&&l.cat!=='move'?l.cat:'';$('#pArea').value=l.area||'';$('#areaL').innerHTML=areas().map(a=>`<option value="${esc(a)}">`).join('');$('#pedit').classList.add('on');$('#pKo').focus()}
$('#pClose').onclick=()=>$('#pedit').classList.remove('on');
$('#pForm').onsubmit=async e=>{e.preventDefault();if(!editId)return;const old=place(editId),l={...old};
  Object.assign(l,{ko:$('#pKo').value.trim()||l.ko,zh:$('#pZh').value.trim(),addr:$('#pAddr').value.trim(),todo:$('#pTodo').value.split('\n').map(s=>s.trim()).filter(Boolean),how:$('#pHow').value.trim(),pay:$('#pPay').value.trim(),tip:$('#pTip').value.trim(),
   ph:$('#pPh').value.split('\n').map(s=>s.split('|').map(x=>x.trim())).filter(a=>a[0]),stay:$('#pStay').checked,fav:$('#pFav').checked,area:$('#pArea').value.trim()});if(!['stay','move'].includes(old.cat)||$('#pCat').value)l.cat=$('#pCat').value;
  if(l.q&&l.zh!==old.zh)delete l.q;
  T.places[editId]=l;$('#pedit').classList.remove('on');if(await saveMeta())toast('장소 정보를 저장했어요');addOpts();all();spots()};

/* ---------- 이벤트 ---------- */
document.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  if(t.dataset.day!=null){stop();D=+t.dataset.day;at=0;tab='todo';all();return}
  if(t.dataset.tab){tab=t.dataset.tab;card();return}
  if(t.dataset.jump!=null){stop();view('map',true);at=+t.dataset.jump;tab='todo';renderMap();card();btns();$('#card').scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest'});return}
  if(t.dataset.mv){const i=+t.dataset.i,j=i+ +t.dataset.mv,st=S.days[D].stops;if(j<0||j>=st.length)return;[st[i],st[j]]=[st[j],st[i]];edited();return}
  if(t.dataset.del!=null){S.days[D].stops.splice(+t.dataset.del,1);edited();return}
  if(t.dataset.v&&t.closest('.bnav')){view(t.dataset.v,true);return}
  if(t.dataset.say){say(t.dataset.say);return}
  if(t.dataset.copy){copy(t.dataset.copy);return}
  if(t.dataset.spf){spFav=!spFav;spArea='';spots();return}
  if(t.dataset.spc){spCat=t.dataset.spc;spArea='';spFav=false;$('#spQ').value='';spots();return}
  if(t.dataset.spa!=null){spArea=t.dataset.spa;spFav=false;spots();return}
  if(t.dataset.spadd){spAdd(t.dataset.spadd);return}
  if(t.dataset.bt){btab=+t.dataset.bt;$('#bq').value='';book();return}
  if(t.dataset.z){big(t.dataset.z,t.dataset.p,t.dataset.m);return}
  if(t.dataset.res!=null){pickRes(+t.dataset.res);return}
  if(t.dataset.ord){const[k,i]=t.dataset.ord.split('|');ordBig(k,i);return}
  if(t.dataset.edit){openEdit(t.dataset.edit);return}
  if(t.dataset.big){const l=place(t.dataset.big),tm=takeMe();big(tm[0]+(l.zh||l.ko)+(l.addr?'\n'+l.addr:''),tm[1]||'','여기로 데려가 주세요: '+l.ko)}
});
function big(z,p,m,ims){const bi=$('#bigI');bi.innerHTML=(ims||[]).map(oimg).join('');loadPhotos(bi);$('#bigv').classList.toggle('scr',!!(ims&&ims.length));$('#bigZ').classList.remove('ord');$('#bigZ').textContent=z;$('#bigP').textContent=p||'';$('#bigM').textContent=m||'';$('#bigZ').style.whiteSpace='pre-line';$('#bigv').classList.add('on');$('#bigX').focus()}
$('#bigX').onclick=()=>$('#bigv').classList.remove('on');
const stripTake=s=>{const tm=takeMe()[0];return s.startsWith(tm)?s.slice(tm.length):s};
$('#bigS').onclick=()=>{const z=$('#bigZ').textContent,tm=takeMe()[0];say(z.startsWith(tm)?tm.replace(/[:：]\s*$/,'')+z.slice(tm.length):z)};
$('#bigC').onclick=()=>copy(stripTake($('#bigZ').textContent));
const VIEWS=['map','plan','wallet','book','spots','wx','check'];
function view(v,push){if(!VIEWS.includes(v))v='map';document.body.dataset.v=v;document.querySelectorAll('.bnav button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.v===v)&&b.setAttribute('aria-current','page'));
  if(push){try{history.replaceState(null,'','#'+v)}catch(e){location.hash=v}}window.scrollTo(0,0);if(v==='wx')wx()}
addEventListener('hashchange',()=>view(location.hash.slice(1)));
let btab=0;
function book(){const B=T.book||[],q=$('#bq').value.trim();
  if(!B.length){$('#btabs').innerHTML='';$('#blist').innerHTML='<p class="sample">아직 표현 모음이 없어요. 장소 정보 수정에서 장소별 표현을 넣을 수 있어요.</p>';return}
  if(btab>=B.length)btab=0;
  $('#btabs').innerHTML=B.map((c,i)=>`<button role="tab" type="button" data-bt="${i}" aria-selected="${!q&&i===btab}">${esc(c[0])}</button>`).join('');
  const items=q?B.flatMap(c=>c[1]).filter(p=>(p[2]+p[0]+p[1]).toLowerCase().includes(q.toLowerCase())):B[btab][1];
  $('#blist').innerHTML=items.map(phRow).join('')||'<p>찾는 표현이 없어요. 다른 단어로 찾아보세요.</p>'}
$('#bq').oninput=book;
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('#bigv').classList.remove('on');$('#pedit').classList.remove('on');setPick(false)}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.f){S.days[D].stops[+t.dataset.i][t.dataset.f]=t.value;edited()}
  const id=t.id;if(id==='stay'||id==='backTime'||id==='backMode'){S.days[D][id]=t.value;edited()}});
$('#fromHotel').onchange=e=>{stop();S.days[D].fromHotel=e.target.checked;at=0;edited()};
$('#next').onclick=()=>{auto=false;go(1)};
$('#whole').onclick=e=>{whole=!whole;e.currentTarget.setAttribute('aria-pressed',whole);e.currentTarget.textContent=whole?'따라가기로 보기':'전체 동선 보기';if(!moving)camTo(targetView(),600)};
$('#tilesBtn').onclick=()=>{tilesOn=!tilesOn;lsSet('tr-tiles-'+TRIP,tilesOn);updTilesBtn();renderMap()};
$('#prev').onclick=()=>{auto=false;go(-1)};
$('#auto').onclick=()=>{auto=!auto;btns();if(auto)go()};
$('#restart').onclick=()=>{stop();at=0;tab='todo';renderMap();card();btns()};
$('#addSel').onchange=e=>{$('#add').classList.toggle('isnew',e.target.value==='__new');const l=(T.places||{})[e.target.value];if(l&&l.m)$('#addMode').value=l.m};
function setPick(on){pick=on;fig.classList.toggle('pick',on)}
$('#pickX').onclick=()=>setPick(false);
$('#srchBtn').onclick=search;
$('#newKo').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();search()}});
$('#pickBtn').onclick=()=>{if(!$('#newKo').value.trim()){$('#newKo').focus();$('#newKo').placeholder='장소 이름을 먼저 적어주세요';return}
  whole=true;$('#whole').setAttribute('aria-pressed','true');$('#whole').textContent='따라가기로 보기';setPick(true);view('map',true);renderMap();fig.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'})};
$('#add').onsubmit=e=>{e.preventDefault();const v=$('#addSel').value;if(v==='__new'){search();return}addStop(v)};
svg.addEventListener('click',async e=>{if(!pick)return;const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(svg.getScreenCTM().inverse()),[lon,lat]=unP(q.x,q.y);
  setPick(false);const o={ko:$('#newKo').value.trim(),zh:'',addr:'',lon,lat,todo:[],ph:[],stay:$('#newStay').checked};const id=await newPlace(o);if(!id)return;
  $('#newKo').value='';$('#newStay').checked=false;$('#add').classList.remove('isnew');if(o.stay&&!lastDay()&&!S.days[D].stay)S.days[D].stay=id;addStop(id)});
const ro=new ResizeObserver(()=>{if(!moving&&S.days.length)renderMap()});ro.observe(fig);

/* ---------- 지갑 ---------- */
const CATS={food:'식사·카페',move:'교통',ticket:'입장·체험',shop:'쇼핑',stay:'숙소',etc:'기타'};
let FX={rate:0,date:'',src:''};
const rate=()=>+S.rate>0?+S.rate:(+FX.rate>0?+FX.rate:(+((T.fx||{}).rate)>0?+T.fx.rate:1));
const won=c=>Math.round(c*rate()).toLocaleString('ko-KR')+'원',cur=c=>sym()+(Math.round(c*100)/100).toLocaleString('ko-KR');
async function fx(){const c=T.cur||'KRW';if(c==='KRW'){FX={rate:1,date:'',src:''};wallet();return}
  const ck=lsGet('tr-fx-'+c);if(ck&&ck.rate)FX=ck;else if(T.fx&&+T.fx.rate)FX={rate:+T.fx.rate,date:T.fx.date||'',src:T.fx.src||''};if(ck&&Date.now()-ck.at<3*3600e3){wallet();quick();return}
  try{const r=await fetch(`https://api.frankfurter.dev/v1/latest?base=${c}&symbols=KRW`);const j=await r.json();if(j&&j.rates&&+j.rates.KRW>0){FX={rate:+j.rates.KRW,date:j.date,src:'유럽중앙은행(ECB) 기준환율',at:Date.now()};lsSet('tr-fx-'+c,FX)}}catch(e){}
  wallet();quick();calc('c')}
$('#noFee')&&$('#noFee').addEventListener('change',async e=>{T.noFee=e.target.checked;wallet();if(await saveMeta())toast(T.noFee?'수수료를 계산에서 뺐어요':'200위안 넘는 QR 결제에 수수료 3%를 계산해요')});
{const mb=$('#motionBtn');if(mb){mb.hidden=!sysReduce;const up=()=>{mb.textContent=reduce?'🚶 걷는 모습 보기':'움직임 줄이기';mb.setAttribute('aria-pressed',String(!reduce))};up();
  mb.onclick=()=>{reduce=!reduce;lsSet('tr-motion',!reduce);document.documentElement.classList.toggle('motion-ok',!reduce);up();toast(reduce?'움직임을 줄였어요':'캐릭터가 걸어서 이동해요')}}}
function rr(k){if(k==='exp')wallet();if(k==='pack')pack();if(k==='diary'){dlog();if(tab==='memo'&&$('#dList'))memoList()}}
const who=o=>o.by?`<span class="by">${esc(o.by)}</span>`:'';
function calc(src){const r=rate(),a=$('#cny'),b=$('#krwIn');if(src==='k'){const v=+b.value;a.value=v?Math.round(v/r*100)/100:''}else if(src!=='none'){const v=+a.value;b.value=v?Math.round(v*r):''}
  const c=+a.value,w=$('#warn'),R=+T.payRule;if(!c){w.className='warn';w.textContent=`${cname()}를 넣으면 원화${R?'와 결제 팁':''}을 바로 보여줘요.`;return}
  if(!R||c<=R){w.className='warn';w.innerHTML=R?`<b style="color:var(--jade)">${R}${esc(cname())} 이하</b> — 알리페이·위챗 수수료 없이 결제돼요. 약 ${esc(won(c))}.`:`약 <b style="color:var(--jade)">${esc(won(c))}</b>`;return}
  const n=Math.ceil(c/R),base=Math.floor(c/n*100)/100,parts=Array.from({length:n},(_,i)=>i<n-1?base:Math.round((c-base*(n-1))*100)/100);
  w.className='warn hot';w.innerHTML=`<b>${R}${esc(cname())} 초과</b> — 알리페이·위챗으로 한 번에 내면 3% 수수료 약 ${esc(cur(c*.03))} (≈${esc(won(c*.03))})가 붙어요. 이렇게 ${n}번 나눠 내면 수수료가 없어요:<div class="splits">${parts.map(p=>`<span>${esc(cur(p))}</span>`).join('')}</div><div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap"><button class="ib" type="button" data-say="分${n===2?'两':n}次付，可以吗？">${SPK} 나눠 내도 되냐고 묻기</button><button class="ib" type="button" data-z="分${n===2?'两':n}次付，可以吗？" data-p="Fēn ${n===2?'liǎng':n} cì fù, kěyǐ ma?" data-m="${n}번 나눠 결제해도 될까요?">크게</button></div><div style="margin-top:6px;font-size:13px;color:var(--mute)">짧은 시간에 여러 번 나누면 결제가 잠시 막힐 수 있어요. 큰 금액은 실물 카드도 방법이에요.</div>`}
function wallet(){
  if(document.activeElement!==$('#rate'))$('#rate').value=Math.round(rate()*100)/100;
  const fn=$('#fxnote'),man=+S.rate>0,dt=String(FX.date||'').split('-');fn.className='fxnote'+(man?' man':'');
  fn.innerHTML=man?`<span class="dot"></span><span>직접 입력한 환율이에요</span> <button type="button" id="fxAuto">자동 환율 쓰기${FX.rate?` (${esc(Math.round(FX.rate*100)/100)}원)`:''}</button>`
    :FX.rate&&FX.date?`<span class="dot"></span><span style="flex:1;min-width:0">자동 · ${dt.length===3?+dt[1]+'월 '+ +dt[2]+'일':esc(FX.date)} ${esc(FX.src||'')}. 카드·환전 때 실제 적용 환율은 조금 달라요.</span>`
    :`<span class="dot"></span><span>환율을 불러오는 중이에요. 안 되면 직접 입력해 주세요.</span>`;
  $('#rateLbl').textContent=`1${cname()} =`;
  calc('none');
  const ex=L.exp.filter(e=>+e.amt>0),tot=ex.reduce((s,e)=>s+ +e.amt,0),R=+T.payRule;
  const feeOk=e=>R&&(e.how==='ali'||e.how==='wx')&&+e.amt>R,feeOn=e=>feeOk(e)&&!T.noFee&&e.fee!==false;
  const fee=ex.filter(feeOn).reduce((s,e)=>s+e.amt*.03,0);
  const nf=$('#noFee');if(nf){nf.closest('label').hidden=!R;nf.checked=!!T.noFee}
  $('#tot').innerHTML=`<div><small>지금까지 쓴 돈</small><b>${esc(cur(tot))}</b></div><div><small>원화로</small><b>${esc(won(tot))}</b></div><div><small>하루 평균</small><b>${esc(won(tot/Math.max(1,new Set(ex.map(e=>e.day)).size)))}</b></div>${fee?`<div><small>낸 것 같은 수수료</small><b>${esc(won(fee))}</b></div>`:''}`;
  const bc={};ex.forEach(e=>bc[e.cat]=(bc[e.cat]||0)+ +e.amt);const mx=Math.max(1,...Object.values(bc));
  $('#bars').innerHTML=Object.keys(CATS).filter(k=>bc[k]).map(k=>`<div class="bar"><span>${CATS[k]}</span><span class="tr"><i style="width:${bc[k]/mx*100}%"></i></span><span>${esc(cur(bc[k]))}</span></div>`).join('');
  const how=T.how||{},byD={};ex.forEach(e=>(byD[e.day]=byD[e.day]||[]).push(e));
  $('#exL').innerHTML=Object.keys(byD).sort((a,b)=>a-b).map(d=>{const its=byD[d].sort((a,b)=>b.ts-a.ts),s=its.reduce((x,e)=>x+ +e.amt,0);
    return`<h3>${esc((S.days[d]||{}).label||'기타')}<small>${esc(cur(s))} · ${esc(won(s))}</small></h3>`+its.map(e=>`<div class="ex"><span class="c">${esc(CATS[e.cat]||'기타')}</span><span class="m">${esc(e.memo||CATS[e.cat]||'')}<small>${esc(how[e.how]||'')} ${who(e)}</small>${feeOk(e)&&!T.noFee?`<button type="button" class="feeb${feeOn(e)?' on':''}" data-exfee="${esc(e.id)}">${feeOn(e)?`수수료 ≈ ${esc(won(e.amt*.03))} · 안 냈으면 누르기`:'수수료 안 냄 ✓'}</button>`:''}</span><span class="a">${esc(cur(+e.amt))}<small>${esc(won(+e.amt))}</small></span><button class="x" type="button" data-exdel="${esc(e.id)}" aria-label="삭제">×</button></div>`).join('')}).join('')||'<p class="sample">아직 적은 경비가 없어요. 위에서 금액을 넣고 적어 보세요.</p>';
  const ds=$('#exDay'),cv0=ds.value;ds.innerHTML=S.days.map((d,i)=>`<option value="${i}">${esc(d.label)}</option>`).join('');ds.value=cv0!==''&&+cv0<S.days.length?cv0:D;
}
function pack(){const it=L.pack.slice().sort((a,b)=>(a.o??a.ts??0)-(b.o??b.ts??0)),d=it.filter(i=>i.done).length;
  $('#pkP').textContent=`${it.length}개 중 ${d}개 챙겼어요`;$('#pkBar').style.width=(it.length?d/it.length*100:0)+'%';
  $('#pkL').innerHTML=it.map(i=>`<li class="${i.done?'done':''}"><label><input type="checkbox" data-pk="${esc(i.id)}" ${i.done?'checked':''}><span>${esc(i.t)}</span></label><button class="x" type="button" data-pkdel="${esc(i.id)}" aria-label="삭제">×</button></li>`).join('')}

/* ---------- 기록·사진 ---------- */
const PH=new Map();
const img=id=>id?`<img data-ph="${esc(id)}" alt="여행 사진">`:'';
async function loadPhotos(root){for(const im of root.querySelectorAll('img[data-ph]:not([src])')){const id=im.dataset.ph;
  try{let u=PH.get(id);if(!u){u=await rpc('travel_photo',{p_code:CODE,p_id:id});if(u&&/^data:image\//.test(u))PH.set(id,u)}if(u&&/^data:image\//.test(u))im.src=u}catch(e){}}}
function dent(e,showPlace){const t=new Date(e.ts||0);return`<div class="dent">${showPlace?`<span class="pl">${esc(place(e.pid).ko)}</span>`:''}${img(e.photo)}${e.text?`<p style="grid-column:1/-1">${esc(e.text)}</p>`:''}<small>${e.by?who(e)+' · ':''}${t.getMonth()+1}/${t.getDate()} ${t.getHours()}:${String(t.getMinutes()).padStart(2,'0')}</small><button class="x" type="button" data-ddel="${esc(e.id)}" aria-label="기록 삭제">×</button></div>`}
function memoList(){const ps=pts(),p=ps[at];if(!p||!$('#dList'))return;const es=L.diary.filter(e=>e.day==D&&e.pid===p.pid).sort((a,b)=>a.ts-b.ts);
  $('#dList').innerHTML=es.map(e=>dent(e,false)).join('')||'<p class="sample" style="margin:0">아직 남긴 기록이 없어요.</p>';loadPhotos($('#dList'))}
function dlog(){if(!S.days[D])return;const es=L.diary.filter(e=>e.day==D).sort((a,b)=>a.ts-b.ts);$('#dayLogT').textContent=`이날의 기록 · ${S.days[D].label}`;
  $('#dayLogL').innerHTML=es.map(e=>dent(e,true)).join('')||'<p class="sample" style="margin:0">아직 이날 남긴 기록이 없어요.</p>';loadPhotos($('#dayLogL'))}
async function shrink(f){const bm=await createImageBitmap(f),s=Math.min(1,1280/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=Math.round(bm.width*s);c.height=Math.round(bm.height*s);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);
  let q=.82,u=c.toDataURL('image/jpeg',q);while(u.length>1400000&&q>.4){q-=.12;u=c.toDataURL('image/jpeg',q)}return u}
let saving=false;
async function saveDiary(){if(saving)return;const p=pts()[at];if(!p)return;const tx=$('#dText').value.trim(),f=$('#dFile')&&$('#dFile').files[0];if(!tx&&!f){toast('글이나 사진을 넣어 주세요');return}
  saving=true;const b=$('#dSave');b.disabled=true;b.textContent='저장 중…';let photo=null;
  try{if(f){const u=await shrink(f);photo=await rpc('travel_add_photo',{p_code:CODE,p_data:u});PH.set(photo,u)}}catch(e){toast('사진을 올리지 못했어요. '+errMsg(e));saving=false;b.disabled=false;b.textContent='기록 남기기';return}
  const ok=await addI('diary',{day:D,pid:p.pid,text:tx,photo});saving=false;if(ok){toast('기록했어요');card()}else{b.disabled=false;b.textContent='기록 남기기'}}
$('#cny').oninput=()=>calc('c');$('#krwIn').oninput=()=>calc('k');
$('#rate').onchange=e=>{const v=+e.target.value;if(v>0){S.rate=v;save();calc('c');wallet()}};
$('#exCat').innerHTML=Object.entries(CATS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
$('#expF').onsubmit=async e=>{e.preventDefault();const a=+$('#exAmt').value;if(!(a>0))return;
  const ok=await addI('exp',{amt:a,cat:$('#exCat').value,how:$('#exHow').value,day:+$('#exDay').value,memo:$('#exMemo').value.trim()});if(ok){$('#exAmt').value='';$('#exMemo').value='';toast('경비를 적었어요')}};
$('#pkF').onsubmit=async e=>{e.preventDefault();const t=$('#pkIn').value.trim();if(!t)return;$('#pkIn').value='';if(!await addI('pack',{t,done:false,o:Date.now()}))$('#pkIn').value=t};
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.pk){updI('pack',t.dataset.pk,{done:t.checked})}if(t.id==='dFile'){$('#dFileT').textContent=t.files[0]?'사진 1장 선택됨':'사진 고르기'}});
document.addEventListener('click',async e=>{const im=e.target.closest('.dent img,.oimgs img');if(im){im.classList.toggle('zoom');return}
  const t=e.target.closest('button');if(!t)return;
  if(t.id==='dSave'){saveDiary();return}
  if(t.id==='fxAuto'){S.rate=null;save();wallet();calc('c');return}
  if(t.dataset.amt){$('#cny').value=t.dataset.amt;calc('c');return}
  const arm=()=>{if(t.dataset.arm)return true;t.dataset.arm=1;t.textContent='삭제?';setTimeout(()=>{t.textContent='×';delete t.dataset.arm},2500);return false};
  if(t.dataset.exfee){const x=L.exp.find(i=>i.id===t.dataset.exfee);if(x)updI('exp',x.id,{fee:x.fee===false?true:false});return}
  if(t.dataset.exdel){if(arm())delI('exp',t.dataset.exdel);return}
  if(t.dataset.pkdel){delI('pack',t.dataset.pkdel);return}
  if(t.dataset.ddel){if(!arm())return;const x=L.diary.find(i=>i.id===t.dataset.ddel);await delI('diary',t.dataset.ddel);if(x&&x.photo){try{await rpc('travel_del_photo',{p_code:CODE,p_id:x.photo})}catch(_){}}}});

/* ---------- 여행 설정 ---------- */
$('#cpUrl').onclick=()=>copy(location.origin+location.pathname);
$('#cpCode').onclick=()=>copy(CODE||'');
$('#myName').onchange=e=>{ME=e.target.value.trim();lsSet('tr-name',ME);toast('이름을 저장했어요')};
$('#saveTitle').onclick=async()=>{T.title=$('#setTitle').value.trim()||T.title;T.sub=$('#setSub').value.trim();if(await saveMeta()){toast('저장했어요');setupTrip()}};
$('#saveCode').onclick=async()=>{const n=$('#newCode').value.trim();if(n.length<6){toast('코드는 6자 이상이어야 해요');return}
  try{await rpc('travel_set_code',{p_code:CODE,p_new:n});CODE=n;lsSet('tr-code',n);$('#codeShow').textContent=n;$('#newCode').value='';cacheTrip();toast('코드를 바꿨어요. 함께 쓰는 사람에게도 새 코드를 알려주세요')}catch(e){toast(errMsg(e))}};
$('#switchTrip').onclick=()=>showGate();

/* ---------- 시작 화면 ---------- */
function showGate(msg){$('#gate').hidden=false;$('#gName').value=ME;$('#gCode').value='';$('#gErr').textContent=msg||'';setTimeout(()=>$('#gCode').focus(),50)}
$('#nCur').innerHTML=Object.entries(CURS).map(([k,v])=>`<option value="${k}">${v[0]} (${k})</option>`).join('');
$('#nLang').innerHTML=Object.entries(LANGS).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
$('#nCur').onchange=e=>{const m={CNY:'zh-CN',JPY:'ja-JP',TWD:'zh-TW',THB:'th-TH',VND:'vi-VN',USD:'en-US',GBP:'en-US',AUD:'en-US',CAD:'en-US',SGD:'en-US',KRW:'ko-KR'}[e.target.value];if(m&&LANGS[m])$('#nLang').value=m};
$('#gOpen').onsubmit=async e=>{e.preventDefault();const c=$('#gCode').value.trim();ME=$('#gName').value.trim();lsSet('tr-name',ME);$('#gErr').textContent='여는 중…';
  try{await openTrip(c);$('#gate').hidden=true;$('#gErr').textContent=''}catch(er){$('#gErr').textContent=errMsg(er)}};
const WD='일월화수목금토';
const ZHB=()=>[['기본',[['你好','Nǐ hǎo','안녕하세요'],['谢谢','Xièxie','고마워요'],['不好意思','Bù hǎoyìsi','실례합니다'],['是','Shì','네'],['不是','Bú shì','아니에요'],['不要','Bú yào','필요 없어요'],['洗手间在哪里？','Xǐshǒujiān zài nǎlǐ?','화장실 어디예요?']]],['식당',[['我要这个','Wǒ yào zhège','이거 주세요'],['不要香菜','Bú yào xiāngcài','고수 빼주세요'],['买单','Mǎidān','계산할게요']]],['결제',[['多少钱？','Duōshao qián?','얼마예요?'],['可以用支付宝吗？','Kěyǐ yòng Zhīfùbǎo ma?','알리페이 되나요?'],['可以刷卡吗？','Kěyǐ shuā kǎ ma?','카드 되나요?']]]];
$('#gNew').onsubmit=async e=>{e.preventDefault();const name=$('#nName').value.trim(),f=$('#nFrom').value,t=$('#nTo').value,code=$('#nCode').value.trim(),c=$('#nCur').value,lang=$('#nLang').value;
  if(!f||!t||t<f){$('#gErr').textContent='날짜를 확인해 주세요.';return}
  const d0=new Date(f+'T00:00:00'),d1=new Date(t+'T00:00:00'),n=Math.round((d1-d0)/864e5)+1;if(n>60){$('#gErr').textContent='60일 이하로 만들어 주세요.';return}
  const dys=Array.from({length:n},(_,i)=>{const d=new Date(d0);d.setDate(d0.getDate()+i);return{label:`${d.getMonth()+1}.${d.getDate()} ${WD[d.getDay()]}`,fromHotel:i>0,stay:'',backMode:'taxi',backTime:'',note:'',stops:[]}});
  const L0=LANGS[lang]||LANGS['en-US'],C0=CURS[c]||['',''];
  const meta={title:name,sub:`${f.replace(/-/g,'.')} – ${t.replace(/-/g,'.')}`,lang,cur:c,curName:C0[0],sym:C0[1],maps:c==='CNY'?'amap':'google',payRule:c==='CNY'?200:0,
    how:c==='CNY'?{ali:'알리페이',wx:'위챗페이',card:'카드',cash:'현금'}:{card:'카드',cash:'현금',app:'간편결제',tcard:'교통카드'},
    takeMe:[L0[1],L0[2]],driverBtn:L0[3],places:{},book:lang==='zh-CN'?ZHB():[],common:[],payph:[],cn:false};
  ME=$('#gName').value.trim()||ME;lsSet('tr-name',ME);$('#gErr').textContent='만드는 중…';
  try{const d=await rpc('travel_create',{p_code:code,p_name:name,p_plan:{days:dys},p_meta:meta});CODE=code;lsSet('tr-code',code);applyTrip(d,false);listen();
    for(const [i,tx] of PACK_BASE.entries()){try{await rpc('travel_put_item',{p_code:code,p_id:'p'+nid(),p_kind:'pack',p_data:{t:tx,done:false,o:i}})}catch(_){}}
    await reload();$('#gate').hidden=true;$('#gErr').textContent='';view('plan',true);toast('새 여행을 만들었어요. 일정 탭에서 장소를 추가해 보세요')}catch(er){$('#gErr').textContent=errMsg(er)}};

/* ---------- 시작 ---------- */
(async()=>{initSb();view(location.hash.slice(1));
  const c=lsGet('tr-cache');
  if(CODE&&c&&c.code===CODE&&c.meta){applyTrip({id:c.id,rev:c.rev,meta:c.meta,plan:c.plan,items:[...(c.items.exp||[]).map(x=>({id:x.id,kind:'exp',data:x})),...(c.items.diary||[]).map(x=>({id:x.id,kind:'diary',data:x})),...(c.items.pack||[]).map(x=>({id:x.id,kind:'pack',data:x}))]},false);syncTxt('연결 중…')}
  if(!CODE){showGate();return}
  try{await openTrip(CODE)}catch(e){if(String(e.message||e).includes('not_found')){lsSet('tr-code',null);CODE=null;showGate('저장된 여행 코드가 바뀌었거나 없어요. 코드를 다시 넣어 주세요.')}else if(!c){showGate(errMsg(e))}else syncTxt('오프라인 · 마지막 저장본을 보고 있어요',false,true)}
})();
}
