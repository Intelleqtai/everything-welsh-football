/* 2026 Full Time "Terrace print": per-club crowd cards.
   YDorf.renderCard(container, clubData, cardId, fmt) -> Promise<HTMLElement>
   clubData = one entry of review.json "clubs"; cardId = supporters | biggest_crowd | average | watched_everywhere |
   biggest_away | best_month | league_rank | unique_1 | unique_2 | summary; fmt = 'feed' (1080x1350) | 'story' (1080x1920).
   The card is a single fixed-size DOM node (.yd). Crests load from YDorf.crestBase (default 'crests/'). */
(function(){
const PAPER='#EDE5D2';
const CREST={'Airbus UK Broughton':'airbus-uk-broughton-fc.svg','Ammanford AFC':'ammanford-afc.svg','Barry Town United':'barry-town-united-afc.png','Briton Ferry Llansawel':'briton-ferry-llansawel-fc.svg','Caernarfon Town':'caernarfon-town-fc.svg','Cambrian United':'cambrian-united-fc.svg','Cardiff Metropolitan University':'cardiff-met-fc.svg','Colwyn Bay':'colwyn-bay-fc.svg',"Connah's Quay Nomads":'connahs-quay-nomads-fc.svg','Flint Town United':'flint-town-united-fc.svg','Haverfordwest County':'haverfordwest-county-afc.svg','Holywell Town':'holywell-town-fc.svg','Llandudno FC':'llandudno-fc.png','Penybont FC':'penybont-fc.png','The New Saints':'the-new-saints-fc.svg','Trefelin Boys & Girls Club':'trefelin-bgc.svg'};
/* primary, secondary (null = white), optional overrides */
const COL={'Airbus UK Broughton':['#1F46B5',null],'Ammanford AFC':['#171717',null],'Barry Town United':['#F2D100','#1F46B5'],'Briton Ferry Llansawel':['#D71920','#1E8A3C'],'Caernarfon Town':['#F2C400','#13AA83'],'Cambrian United':['#ADD8E6','#000080'],'Cardiff Metropolitan University':['#8B0000','#000066'],'Colwyn Bay':['#7F1734','#7ACBE5'],"Connah's Quay Nomads":['#E10600','#171717'],'Flint Town United':['#171717','#C60302'],'Haverfordwest County':['#0B3FD1',null],'Holywell Town':['#E4002B',null],'Llandudno FC':['#171717',null],'Penybont FC':['#1D4ED8','#E2332B','#151548'],'The New Saints':['#00843D',null],'Trefelin Boys & Girls Club':['#D0202A','#171717']};
const NORM=s=>s.replace(/\u2019/g,"'");
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const lum=c=>{const [r,g,b]=hex(c).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
const cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const mix=(c,t,p)=>{const a=hex(c),b=hex(t);return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*p).toString(16).padStart(2,'0')).join('')};
const textOn=c=>cr(c,'#14161A')>=cr(c,'#F7F2E6')?'#14161A':'#F7F2E6';
function theme(name){
  const k=NORM(name),d=COL[k]||['#0B5D51',null];
  const a=d[0];let b=d[1]||mix(a,PAPER,.5);
  let main=a,shadow=b;
  if(cr(a,PAPER)<3.2){ if(cr(b,PAPER)>=3.2){main=b;shadow=a}else{main=b;let i=0;while(cr(main,PAPER)<3.4&&i++<30)main=mix(main,'#000000',.06);shadow=a} }
  const dark=d[2]||(lum(main)<.02?'#171717':mix(main,'#000000',.62));
  return {a,b,main,shadow,dark,fieldFg:textOn(a),stampbg:b,stampfg:textOn(b),paper:PAPER};
}
const LONG={'Cardiff Metropolitan University':'Cardiff Met','Trefelin Boys & Girls Club':'Trefelin','Briton Ferry Llansawel':'Briton Ferry'};
const nm=n=>LONG[NORM(n)]||n;
let UID=0;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const N=v=>Math.round(v).toLocaleString('en-GB');
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const dt=s=>{const [y,m,d]=s.split('-').map(Number);const w=new Date(Date.UTC(y,m-1,d)).getUTCDay();return {long:`${d} ${MONTHS[m-1]} ${y}`,short:`${d} ${MONTHS[m-1]}`,day:DAYS[w]}};
const ord=n=>n+(n%10==1&&n!=11?'st':n%10==2&&n!=12?'nd':n%10==3&&n!=13?'rd':'th');
const split=n=>{const s=N(n);const i=s.indexOf(',');return i<0?[s]:[s.slice(0,i+1),s.slice(i+1)]};

/* halftone dots */
function dotCircles(w,h,cell,rot,fn){
  const cx=w/2,cy=h/2,R=Math.hypot(w,h)/2,out=[];const r=rot*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  for(let i=-R;i<=R;i+=cell)for(let j=-R;j<=R;j+=cell){
    const x=cx+i*c-j*s,y=cy+i*s+j*c;if(x<-cell||y<-cell||x>w+cell||y>h+cell)continue;
    const v=Math.max(0,Math.min(1,fn(x/w,y/h)));if(v<.03)continue;
    out.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(cell*.74*Math.sqrt(v)).toFixed(2)}"/>`);}
  return out.join('');
}
function dotsURI(w,h,cell,rot,fn,fill='#000'){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g fill="${fill}">${dotCircles(w,h,cell,rot,fn)}</g></svg>`;
  return `url('data:image/svg+xml;utf8,${encodeURIComponent(svg).replace(/'/g,'%27')}')`;
}
/* shield: a clean shape drawn from the crest silhouette idea (not the crest itself), filled with halftone dots */
function shield(w,h,fill,id,opacity,mode){
  const path=`M${w*.04} ${h*.03}H${w*.96}V${h*.5}C${w*.96} ${h*.76} ${w*.72} ${h*.89} ${w*.5} ${h*.98}C${w*.28} ${h*.89} ${w*.04} ${h*.76} ${w*.04} ${h*.5}Z`;
  const dots=dotCircles(w,h,16,0,(x,y)=>mode==='solid'?.9:(1.05-y*.55-x*.25));
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;opacity:${opacity}"><defs><clipPath id="${id}"><path d="${path}"/></clipPath></defs><g clip-path="url(#${id})" fill="${fill}">${dots}</g><path d="${path}" fill="none" stroke="${fill}" stroke-width="10"/></svg>`;
}
const mis=(t,fs,extra='')=>`<span class="mis num" data-t="${esc(t)}" style="font-size:${fs}px;${extra}">${esc(t)}</span>`;
const sticker=(src,h,rot,extra='')=>`<img class="sticker" src="${src}" style="width:${Math.round(h*1.25)}px;height:${h}px;transform:rotate(${rot}deg);${extra}">`;

/* ---------- cards ---------- */
const CARDS={};

CARDS.supporters=x=>{
  const {k,s,T,name,H,story}=x,n=k.headline_number,parts=split(n);
  const sw=640,sh=760;
  const bg=`<div class="abs" style="left:400px;top:${H-730}px;transform:rotate(8deg);mix-blend-mode:multiply">${shield(sw,sh,T.shadow,x.id('sh'),.75)}</div>`;
  const body=`<div class="body" style="top:${story?330:250}px;bottom:${story?250:150}px;justify-content:flex-start">
    ${k.headline_prefix?`<div class="pill mono">${esc(k.headline_prefix)}</div>`:''}
    <div class="rel" style="margin-left:-12px"><span class="mis num" data-t="${esc(N(n))}" data-fit="975,430" style="font-size:430px">${esc(N(n))}</span>
      <div class="stamp abs" style="width:210px;height:210px;right:-4px;top:${story?330:270}px;transform:rotate(11deg);flex-direction:column;font-size:27px"><span class="num" style="font-size:96px;line-height:.9">${s.home_games}</span><span style="margin-top:6px">home<br>games</span></div></div>
    <div style="flex:1"></div>
    <div class="copy" style="width:760px;margin-bottom:36px;background:var(--paper);padding:22px 26px 20px;margin-left:-26px;border:4px solid var(--dark)"><b>supporters</b> came to watch ${esc(name)} at home in 2026</div></div>`;
  const scarf=`<div class="abs" style="left:-50px;top:${H-150}px;width:1180px;height:100px;transform:rotate(-1.6deg)"><div style="width:1180px;height:70px;background:repeating-linear-gradient(90deg,var(--a) 0 96px,var(--paper) 96px 112px,var(--b) 112px 160px,var(--paper) 160px 176px);mix-blend-mode:multiply"></div><div style="width:1180px;height:26px;background:repeating-linear-gradient(90deg,var(--a) 0 6px,transparent 6px 14px);opacity:.85;-webkit-mask-image:linear-gradient(#000,transparent);mask-image:linear-gradient(#000,transparent)"></div></div>`;
  return bg+body+scarf;
};

CARDS.biggest_crowd=x=>{
  const {k,s,T,name,H,story,club}=x,m=k.matches[0],d=dt(s.date),n=k.headline_number;
  x.field=T.a;x.dark=true;
  const fieldDots=`<div class="abs" style="left:0;top:0;width:1080px;height:${H}px;background:${T.dark};mix-blend-mode:multiply;opacity:.55;-webkit-mask-image:${dotsURI(1080,H,22,15,(a,b)=>Math.max(0,(b-.55)*2.2)+Math.max(0,(.3-b)*1.3))};mask-image:${dotsURI(1080,H,22,15,(a,b)=>Math.max(0,(b-.55)*2.2)+Math.max(0,(.3-b)*1.3))}"></div>`;
  const rk=s.rank_shown?s.league_game_rank:null;
  const stampTxt=rk===1?'Biggest crowd in the Cymru Premier in 2026':rk?`${ord(rk)} biggest crowd in the Cymru Premier in 2026`:'Biggest home crowd of 2026';
  const tw=930,th=640,mask='radial-gradient(circle 38px at 0 54%,#0000 97%,#000),radial-gradient(circle 38px at 100% 54%,#0000 97%,#000)';
  const msk=`-webkit-mask-image:${mask};mask-image:${mask};-webkit-mask-composite:source-in;mask-composite:intersect`;
  const nsz=name.length>20?38:44;
  const ticket=`<div class="rel" style="width:${tw}px;height:${th}px;transform:rotate(-4.5deg);margin:0 auto">
    <div class="abs" style="inset:0;left:18px;top:18px;background:${T.dark};${msk}"></div>
    <div class="abs" style="inset:0;background:#F1EADA;${msk}">
      <div class="abs" style="left:36px;top:26px;width:650px;bottom:26px;display:flex;flex-direction:column;justify-content:space-between">
        <div class="mono" style="font-size:24px;color:${T.dark}">ADMIT ONE · HOME TERRACE</div>
        <div style="margin-left:-10px">${mis(N(n),300,'').replace('class="mis num"','class="mis num" data-fit="640,300"')}</div>
        <div style="font-size:${nsz}px;line-height:1.05;letter-spacing:-.02em;color:${T.dark}">${esc(name)}<br><span style="font-weight:500">v ${esc(nm(s.opponent))}</span></div>
        <div class="mono" style="font-size:23px;line-height:1.35;color:${T.dark}">${d.day.toUpperCase()} ${d.long.toUpperCase()}<br>${esc((club.venue||'').toUpperCase())}</div>
      </div>
      <div class="abs" style="left:712px;top:0;bottom:0;border-left:5px dashed ${T.dark}"></div>
      <div class="abs" style="left:730px;top:40px;width:200px;height:${th-80}px">
        <div class="abs" style="left:10px;top:20px">${x.crest(180,'transform:rotate(4deg)')}</div>
        <div class="mono abs" style="left:0;bottom:6px;width:100%;font-size:22px;line-height:1.3;color:${T.dark};text-align:center">BIGGEST<br>CROWD<br>OF 2026</div></div>
    </div>
    <div class="stamp abs" style="width:300px;height:300px;right:-44px;bottom:-110px;font-size:34px;padding:0 26px;transform:rotate(-10deg)">${esc(stampTxt)}</div>
  </div>`;
  const note=k.note?`<div class="mono tape abs" style="left:60px;bottom:-125px;transform:rotate(2deg)">${esc(k.note)}</div>`:'';
  const body=`<div class="body" style="top:${story?460:330}px;bottom:${story?330:130}px;justify-content:flex-start"><div class="rel">${ticket}${note.replace('bottom:-125px','top:'+(th+68)+'px')}</div></div>`;
  return fieldDots+body;
};

CARDS.average=x=>{
  const {k,s,T,name,H,story}=x,ms=k.matches,n=k.headline_number;
  const txt=N(n);
  const bh=story?560:270,bw=952,gap=9,N_=ms.length,w=(bw-gap*(N_-1))/N_,mx=Math.max(...ms.map(m=>m.attendance));
  let bars='';ms.forEach((m,i)=>{const hh=m.attendance/mx*bh,hot=m.special_event;bars+=`<div class="abs" style="left:${i*(w+gap)}px;top:${bh-hh}px;width:${w}px;height:${hh}px;background:${hot?T.shadow:T.main};mix-blend-mode:multiply"></div>`});
  const ay=bh-s.average/mx*bh;
  const hasBash=ms.some(m=>m.special_event);
  const bc=x.get('biggest_crowd'),bash=bc&&bc.note?bc.note.replace(/,? ?free entry/i,'').trim():'';
  const growth=s.growth_shown&&k.growth_pct!=null?`<b>This season so far: up ${k.growth_pct}% on 2025/26</b>${s.includes_free_entry_event&&bash?`, not counting the free-entry ${esc(bash)}.`:'.'}`:'';
  const numHT=dotsURI(960,470,14,15,(a,b)=>1.25-b*.85,T.main);
  const body=`<div class="body" style="top:${story?300:236}px;bottom:${story?130:120}px;justify-content:flex-start">
    <div class="rel" style="margin-left:-8px;width:1000px"><span class="num abs" data-fit="960,600" style="font-size:600px;left:20px;top:16px;color:${T.shadow}">${esc(txt)}</span><span class="num" data-fit="960,600" style="position:relative;display:inline-block;padding:.14em 0 .08em;margin:-.14em 0 -.08em;font-size:600px;color:transparent;-webkit-text-fill-color:transparent;background-image:${numHT.replace('%27','%27')};background-size:100% 100%;-webkit-background-clip:text;background-clip:text;background-color:transparent">${esc(txt)}</span></div>
    <div class="copy" style="margin-top:30px"><b>per home game</b> on average, 2026</div>
    <div style="flex:1"></div>
    <div class="rel" style="width:${bw}px;height:${bh}px;margin-bottom:52px">${bars}
      <div class="abs" style="left:-20px;right:-20px;top:${ay}px;border-top:4px dashed ${T.dark}"></div>
      <div class="abs mono" style="right:0;top:${ay-42}px;font-size:23px;background:var(--paper);padding:2px 8px;color:${T.dark}">avg ${N(n)}</div>
      <div class="abs" style="left:0;right:0;top:${bh}px;border-top:5px solid ${T.dark}"></div>
      <div class="abs mono" style="left:0;top:${bh+14}px;font-size:22px;color:${T.dark};white-space:nowrap">each bar is a home game in 2026${hasBash?' · '+(T.shadow===T.b?'':'')+'tall bar: free entry':''}</div></div>
    ${growth?`<div class="small" style="width:860px;margin-top:20px">${growth}</div>`:''}
  </div>`;
  return body;
};

CARDS.watched_everywhere=x=>{
  const {k,s,T,name,H,story}=x;
  const cd=540,ov=128;
  const circ=(left,bg,fg,label,val)=>`<div class="abs" style="left:${left}px;top:0;width:${cd}px;height:${cd}px;border-radius:50%;background:${bg};mix-blend-mode:multiply"></div>`;
  const txt=(left,fg,label,val,al)=>`<div class="abs" style="left:${left}px;top:0;width:${cd}px;height:${cd}px;display:flex;flex-direction:column;justify-content:center;align-items:${al};color:${fg};padding:0 ${al==='flex-start'?'60px 0 60px':'60px 0 60px'}"><div class="mono" style="font-size:26px;margin-bottom:12px">${label}</div><span class="num" data-fit="${cd-ov-80},150" style="font-size:150px;display:inline-block">${N(val)}</span></div>`;
  const body=`<div class="body" style="top:${story?330:250}px;bottom:${story?200:190}px;justify-content:flex-start">
   ${k.headline_prefix?`<div class="pill mono">${esc(k.headline_prefix)}</div>`:''}
   <div style="margin-left:-6px"><span class="mis num" data-t="${N(k.headline_number)}" data-fit="960,330" style="font-size:330px">${N(k.headline_number)}</span></div>
   <div class="copy" style="margin-top:34px;width:820px"><b>people watched ${esc(name)} play</b> in 2026, home and away</div>
   <div style="flex:1"></div>
   <div class="rel" style="width:952px;height:${cd}px;margin-bottom:0">
     ${circ(0,T.a)}${circ(952-cd,T.b)}
     ${txt(0,T.fieldFg,k.headline_prefix?'HOME · AT LEAST':'HOME',s.home_total,'flex-start')}
     <div class="abs" style="left:${952-cd}px;top:0;width:${cd}px;height:${cd}px;display:flex;flex-direction:column;justify-content:center;align-items:flex-end;color:${T.stampfg};padding:0 60px"><div class="mono" style="font-size:26px;margin-bottom:12px">${k.headline_prefix?'AWAY · AT LEAST':'AWAY'}</div><span class="num" data-fit="${cd-ov-80},150" style="font-size:150px;display:inline-block">${N(s.away_total)}</span></div>
   </div></div>`;
  return body;
};

CARDS.biggest_away=x=>{
  const {k,s,T,name,H,story}=x,d=dt(s.date),opp=nm(s.opponent);
  const shape='polygon(16% 0,84% 0,100% 12%,100% 100%,0 100%,0 12%)';
  const tag=`<div class="rel" style="width:400px;height:430px;margin-left:auto;margin-right:30px;transform:rotate(6deg)">
    <div class="abs" style="inset:0;left:14px;top:14px;background:${T.dark};clip-path:${shape}"></div>
    <div class="abs" style="inset:0;background:${T.a};color:${T.fieldFg};clip-path:${shape};padding:78px 30px 24px;display:flex;flex-direction:column;justify-content:space-between">
      <div class="abs" style="left:50%;top:30px;width:34px;height:34px;margin-left:-17px;border-radius:50%;background:var(--paper)"></div>
      <div class="mono" style="font-size:26px">AWAY DAY</div>
      <div style="font-size:${opp.length>20?42:54}px;line-height:1;letter-spacing:-.025em">at<br>${esc(opp)}</div>
      <div class="mono" style="font-size:23px;line-height:1.3">${d.day.toUpperCase()}<br>${d.long.toUpperCase()}</div></div>
    <div class="abs" style="left:50%;top:-36px;width:6px;height:58px;margin-left:-3px;background:${T.dark}"></div></div>`;
  const body=`<div class="body" style="top:${story?330:290}px;bottom:${story?150:130}px;justify-content:flex-start">
    <div style="padding-top:30px">${tag}</div>
    <div style="flex:1"></div>
    <div style="margin-left:-6px"><span class="mis num" data-t="${N(k.headline_number)}" data-fit="960,380" style="font-size:380px">${N(k.headline_number)}</span></div>
    <div class="copy" style="margin-top:40px;width:900px"><b>biggest away crowd</b> of 2026</div></div>`;
  return body;
};

CARDS.best_month=x=>{
  const {k,s,T,name,H,story}=x,mon=s.month,all=s.all_months||{};
  const SM=['J','F','M','A','M','J','J','A','S','O','N','D'];
  const vals=MONTHS.map(m=>all[m]?all[m].average:0),mx=Math.max(...vals,1);
  let strip='';MONTHS.forEach((m,i)=>{const v=vals[i],hh=v?Math.max(10,v/mx*130):0,best=m===mon;strip+=`<div style="width:64px;height:170px;position:relative"><div class="abs" style="left:6px;right:6px;bottom:30px;height:${hh}px;background:${best?T.main:T.shadow};mix-blend-mode:multiply"></div><div class="mono abs" style="left:0;right:0;bottom:0;text-align:center;font-size:22px;color:${T.dark};${best?'':'opacity:.6'}">${SM[i]}</div></div>`});
  const sheet=`<div class="rel" style="width:900px;margin:0 auto;transform:rotate(2.2deg)">
    <div class="abs" style="inset:0;left:20px;top:20px;background:${T.shadow};mix-blend-mode:multiply"></div>
    <div class="rel" style="background:#F1EADA;border:6px solid ${T.dark}">
      <div style="background:${T.a};color:${T.fieldFg};padding:26px 36px 20px;display:flex;justify-content:space-between;align-items:center;gap:20px;height:210px;overflow:hidden"><span class="num" data-fit="640,160" style="font-size:160px;line-height:1">${esc(mon)}</span><span class="mono" style="font-size:24px;text-align:right;line-height:1.4">BUSIEST<br>HOME<br>MONTH</span></div>
      <div style="padding:28px 36px 0"><span class="mis num" data-t="${N(k.headline_number)}" data-fit="820,340" style="font-size:340px">${N(k.headline_number)}</span></div>
      <div style="padding:22px 36px 0;font-size:40px;line-height:1.1;letter-spacing:-.02em"><b>per game</b> at home, across ${s.games} games</div>
      <div style="display:flex;justify-content:space-between;padding:30px 36px 28px;margin-top:6px;border-top:4px dashed ${T.dark};margin:34px 0 0">${strip}</div>
    </div></div>`;
  return `<div class="body" style="top:${story?300:250}px;bottom:${story?170:140}px">${sheet}<div class="copy" style="margin-top:52px;font-size:40px">${esc(name)}'s busiest month at home in 2026</div></div>`;
};

CARDS.league_rank=x=>{
  const {k,s,T,name,H,story}=x,v=k.variant,cnt=s.clubs_ranked||16;
  let big,sub='',mode='rank',idx=null;
  if(v==='average_top3'){big=ord(s.average_rank);idx=s.average_rank-1}
  else if(v==='growth_top3'){big=ord(s.growth_rank);idx=s.growth_rank-1}
  else if(v==='average_top_half'||v==='growth_top_half'){big='Top half';mode='half'}
  else{const sup=x.get('supporters');big=N(sup.headline_number);mode='all';sub=sup.headline_prefix||''}
  const kick={average_top3:'AVERAGE HOME CROWD',growth_top3:'GROWTH IN AVERAGE CROWD',average_top_half:'AVERAGE HOME CROWD',growth_top_half:'GROWTH IN AVERAGE CROWD',part_of_the_total:'PART OF THE TOTAL'}[v]||'LEAGUE';
  let pips='';
  for(let i=0;i<cnt;i++){
    const hh=60+(cnt-1-i)*(story?30:17);let col=T.shadow,op=1;
    if(mode==='rank')col=i===idx?T.main:T.shadow;
    else if(mode==='half')col=i<cnt/2?T.main:T.shadow;
    else col=T.main;
    if(mode!=='all'&&!(mode==='rank'&&i===idx)&&!(mode==='half'&&i<cnt/2))op=.5;
    pips+=`<div style="width:50px;height:${hh}px;background:${col};opacity:${op};mix-blend-mode:multiply"></div>`;
  }
  return `<div class="body" style="top:${story?300:250}px;bottom:${story?140:130}px;justify-content:flex-start">
    <div class="mono" style="font-size:26px;margin-bottom:22px">${kick} · ${cnt} CLUBS</div>
    ${sub?`<div class="pill mono">${sub}</div>`:''}
    <div style="margin-left:-8px"><span class="mis num" data-t="${esc(big)}" data-fit="980,${mode==='half'?330:440}" style="font-size:440px;${mode==='half'?'':''}">${esc(big)}</span></div>
    <div class="copy" style="margin-top:44px;width:900px">${esc(k.copy)}</div>
    <div style="flex:1"></div>
    <div style="display:flex;align-items:flex-end;justify-content:space-between;width:952px;border-bottom:5px solid ${T.dark}">${pips}</div>
  </div>`;
};

/* unique cards */
const pn=s=>parseInt(String(s).replace(/,/g,''),10);
CARDS.unique=x=>{
  const {k,s,T,name,H,story}=x,f=k.family,n=k.headline_number,copy=k.copy;
  const top=story?300:250,bot=story?150:130;
  const wrap=inner=>`<div class="body" style="top:${top}px;bottom:${bot}px;justify-content:flex-start">${inner}</div>`;
  const big=(t,fs,mx)=>`<div style="margin-left:-8px"><span class="mis num" data-t="${esc(t)}" data-fit="980,${fs}" style="font-size:${fs}px">${esc(t)}</span></div>`;
  const cp=(t,mt=40,fs=44)=>`<div class="copy" style="margin-top:${mt}px;width:920px;font-size:${fs}px">${t}</div>`;
  if(f==='record_avg'){
    const yr=s.records_from_season||(copy.match(/\((\d{4})\/\d{2} onwards\)/)||[])[1]||''; /* FALLBACK: parses copy if supporting.records_from_season missing */
    const own=x.get('average')&&x.get('average').supporting.includes_free_entry_event;
    const line=own?`Even without the Big Bont Bash, ${N(n)} a game. Our best season since ${yr}.`:`${N(n)} a game so far in 2026/27, the best home average at ${esc(name)} since ${yr}.`;
    const pb=s.previous_best,bh=story?560:330,h2=bh,h1=Math.round(bh*pb/n);
    const bars=`<div style="display:flex;align-items:flex-end;gap:34px;height:${bh}px;margin-top:auto">
      <div style="width:250px;position:relative;height:${h1}px;background:${T.shadow};mix-blend-mode:multiply"><div class="mono abs" style="left:14px;top:12px;font-size:24px;color:${textOn(T.shadow)}">PREVIOUS<br>BEST<br>${N(pb)}</div></div>
      <div style="width:250px;position:relative;height:${h2}px;background:${T.main};mix-blend-mode:multiply"><div class="mono abs" style="left:14px;top:12px;font-size:24px;color:${textOn(T.main)}">NOW<br>${N(n)}</div></div>
      <div class="stamp" style="width:300px;height:300px;font-size:33px;padding:0 28px;align-self:flex-start;transform:rotate(-9deg);margin-left:auto">Best Cymru Premier average since ${yr} (season so far)</div></div>
      <div style="border-top:5px solid ${T.dark};width:952px;margin-top:0"></div>`;
    return wrap(`<div class="mono" style="font-size:26px;margin-bottom:20px">HOME AVERAGE · 2026/27 SO FAR</div>${big(N(n),380)}${cp(line,34,42)}<div style="flex:1"></div>${bars}`);
  }
  if(f==='growth'){
    let st='';for(let i=0;i<9;i++){const hh=60+i*44;st+=`<div style="width:94px;height:${hh}px;background:${i%2?T.shadow:T.main};mix-blend-mode:multiply"></div>`}
    return wrap(`<div class="mono" style="font-size:26px;margin-bottom:20px">2026/27 SO FAR</div>${big('+'+n+'%',360)}${cp(esc(copy),34,42)}<div style="flex:1"></div><div style="display:flex;gap:12px;align-items:flex-end;height:${story?620:470}px;border-bottom:5px solid ${T.dark};width:952px">${st}</div>`);
  }
  if(f&&/^run\d+$/.test(f)){
    const th=k.supporting.threshold;let tk='';
    for(let i=0;i<n;i++)tk+=`<div style="width:172px;height:140px;background:${i%2?T.shadow:T.main};mix-blend-mode:multiply;position:relative;-webkit-mask-image:radial-gradient(circle 14px at 0 50%,#0000 97%,#000),radial-gradient(circle 14px at 100% 50%,#0000 97%,#000);-webkit-mask-composite:source-in;mask-image:radial-gradient(circle 14px at 0 50%,#0000 97%,#000),radial-gradient(circle 14px at 100% 50%,#0000 97%,#000);mask-composite:intersect"><div class="mono abs" style="left:14px;top:12px;font-size:22px;color:${textOn(i%2?T.shadow:T.main)}">${i+1}</div></div>`;
    return wrap(`<div class="mono" style="font-size:26px;margin-bottom:20px">THE RUN · 2026</div>${big(String(n),460)}${cp(`<b>home games in a row</b> at ${N(th)}+`,24,52)}<div style="flex:1"></div><div style="display:flex;flex-wrap:wrap;gap:14px;width:952px;margin-bottom:26px">${tk}</div>${cp(esc(copy),0,36)}`);
  }
  if(f==='holiday'||f==='friday'){
    let o,og,g;
    if(f==='holiday'&&s.term_time_average!=null){o=s.term_time_average;og=s.term_time_games;g=s.holiday_games}
    else if(f==='friday'&&s.other_days_average!=null){o=s.other_days_average;og=s.other_days_games;g=s.friday_games}
    else if(f==='holiday'){/* FALLBACK: copy parse */const m=copy.match(/against ([\d,]+) in term time \((\d+) games\)/),m2=copy.match(/\((\d+) games\)/);o=m&&pn(m[1]);og=m&&m[2];g=m2&&m2[1]}
    else{/* FALLBACK: copy parse */const m=copy.match(/\(([\d,]+), (\d+) games\)/),m2=copy.match(/\((\d+) games\)/);o=m&&pn(m[1]);og=m&&m[2];g=m2&&m2[1]}
    const lab1=f==='holiday'?'SCHOOL HOLIDAYS':'FRIDAY NIGHTS',lab2=f==='holiday'?'TERM TIME':'OTHER DAYS';
    const bh=story?600:300;let cmp='';
    if(o){const h1=bh,h2=Math.max(40,Math.round(bh*o/n));
      cmp=`<div style="display:flex;align-items:flex-end;gap:30px;height:${bh}px;margin-top:auto"><div style="width:300px;height:${h1}px;background:${T.main};mix-blend-mode:multiply;position:relative"><div class="mono abs" style="left:16px;top:14px;font-size:24px;color:${textOn(T.main)};line-height:1.3">${lab1}<br>${N(n)}</div></div><div style="width:300px;height:${h2}px;background:${T.shadow};mix-blend-mode:multiply;position:relative"><div class="mono abs" style="left:16px;top:14px;font-size:24px;color:${textOn(T.shadow)};line-height:1.3">${lab2}<br>${N(o)}</div></div><div class="stamp" style="width:250px;height:250px;font-size:44px;align-self:flex-start;transform:rotate(9deg);margin-left:auto;flex-direction:column"><span class="num" style="font-size:92px;line-height:.9">+${Math.round(k.supporting.uplift_pct)}%</span><span style="font-size:24px;margin-top:6px">${f==='holiday'?'in the holidays':'on Fridays'}</span></div></div><div style="border-top:5px solid ${T.dark};width:952px"></div>`}
    return wrap(`<div class="mono" style="font-size:26px;margin-bottom:20px">${f==='holiday'?'SCHOOL HOLIDAY HOME GAMES':'FRIDAY NIGHT HOME GAMES'}</div>${big(N(n),400)}${cp(`<b>${esc(k.headline_unit)}</b>`,26,48)}<div style="flex:1"></div>${cmp}${cp(esc(copy),32,34)}`);
  }
  if(f==='bankhol'){
    const m=k.matches[0];let fl='';const cnt=11;
    for(let i=0;i<cnt;i++){const xx=i*100,yy=Math.sin(i/(cnt-1)*Math.PI)*-1*0+ (Math.pow((i-(cnt-1)/2)/((cnt-1)/2),2)*60);fl+=`<polygon points="${xx+8},${yy} ${xx+92},${yy} ${xx+50},${yy+100}" fill="${i%2?T.shadow:T.main}" style="mix-blend-mode:multiply"/>`}
    const bunt=`<svg class="abs" width="1080" height="260" style="left:0;top:${top-30}px" viewBox="-20 -10 1100 260"><path d="M0 0 Q550 90 1080 0" fill="none" stroke="${T.dark}" stroke-width="4" transform="translate(0,40)"/>${fl}</svg>`;
    const d=dt(m.date);
    return bunt+wrap(`<div style="height:150px"></div><div class="mono" style="font-size:26px;margin-bottom:20px">BANK HOLIDAY · ${d.long.toUpperCase()}</div>${big(N(n),400)}${cp(`<b>${esc(name)} v ${esc(nm(m.opponent))}</b>, August Bank Holiday Monday`,34,46)}<div style="flex:1"></div>${cp(esc(copy),0,34)}`);
  }
  if(f==='peak'){
    const pk=k.matches[0].attendance,own=s.own_average,D1=story?720:520,D2=Math.round(D1/Math.sqrt(n));
    const cir=`<div class="rel" style="width:${D1}px;height:${D1}px;margin:auto"><div class="abs" style="left:0;top:0;width:${D1}px;height:${D1}px;border-radius:50%;background:${T.main};mix-blend-mode:multiply"></div><div class="abs" style="left:${(D1-D2)/2}px;bottom:0;width:${D2}px;height:${D2}px;border-radius:50%;background:${T.shadow}"></div><div class="mono abs" style="left:0;right:0;top:${D1*.1}px;text-align:center;font-size:30px;color:${textOn(T.main)};line-height:1.35">BIGGEST CROWD<br><span style="font-size:60px;font-family:'Bricolage Grotesque';font-weight:800;letter-spacing:-.03em">${N(pk)}</span></div><div class="mono abs" style="left:${(D1-D2)/2}px;width:${D2}px;bottom:${D2*.22}px;text-align:center;font-size:26px;color:${textOn(T.shadow)};line-height:1.35">USUAL CROWD<br><span style="font-size:48px;font-family:'Bricolage Grotesque';font-weight:800;letter-spacing:-.03em">${N(own)}</span></div></div>`;
    return wrap(`<div class="mono" style="font-size:26px;margin-bottom:12px">BIGGEST CROWD V USUAL CROWD</div>${big(n+'\u00d7',300)}${cp(esc(copy),26,36)}<div style="flex:1"></div>${cir}`);
  }
  /* generic fallback */
  return wrap(`${big(N(n),420)}${cp(`<b>${esc(k.headline_unit)}</b>`,26,48)}${cp(esc(copy),30,38)}`);
};

CARDS.summary=x=>{
  const {k,s,T,name,H,story,club}=x;
  const sup=x.get('supporters').headline_number,gm=x.get('supporters').supporting.home_games,wa=x.get('watched_everywhere');
  const top=story?330:292,gy=top+118,rh=story?330:278;
  const tsz=Math.min(84,Math.floor(952/(name.length*.52)));
  const title=`<div class="abs" style="left:64px;top:${top-50}px;width:952px"><div style="font-size:${tsz}px;letter-spacing:-.04em;line-height:.92;white-space:nowrap">${esc(name)}</div><div class="mono" style="font-size:27px;margin-top:14px">THE CROWD, 2026 · ${gm} HOME GAMES</div></div>`;
  const cell=(l,t,w,h,bg,fg,num,fs,lab,pre,extra='')=>`<div class="abs" style="left:${l}px;top:${t}px;width:${w}px;height:${h}px;border:6px solid ${T.dark};background:${bg};color:${fg};overflow:hidden">${extra}<div style="position:absolute;left:22px;top:${pre?44:20}px;white-space:nowrap">${pre?`<div class="mono" style="font-size:24px;position:absolute;left:2px;top:-30px">${pre}</div>`:''}<span class="num" data-fit="${w-60},${fs}" style="font-size:${fs}px;display:inline-block;color:${fg}">${esc(num)}</span></div><div style="position:absolute;left:24px;bottom:16px;right:16px;font-size:30px;font-weight:500;line-height:1.1;letter-spacing:-.01em">${lab}</div></div>`;
  const bc=x.get('biggest_crowd'),av=x.get('average');
  const ink=T.b;
  let h='';
  const sh1=`<div class="abs" style="right:34px;top:30px">${shield(150,185,'#F7F2E6',x.id('sx'),.8)}</div>`;
  h+=cell(64,gy,952,rh,T.a,T.fieldFg,N(sup),222,'<b style="font-weight:800">supporters</b> at home',x.get('supporters').headline_prefix?'AT LEAST':'',sh1);
  h+=cell(64,gy+rh-6,472,rh,'#F1EADA',T.dark,N(bc.headline_number),136,`biggest crowd<br>v ${esc(nm(bc.supporting.opponent))}`,'');
  h+=cell(530,gy+rh-6,486,rh,T.b,T.stampfg,N(av.headline_number),160,'per home game','');
  h+=cell(64,gy+rh*2-12,952,rh,T.dark,'#F7F2E6',N(wa.headline_number),205,`watched ${esc(name)} play, home and away`,wa.headline_prefix?'AT LEAST':'');
  const foot=`<div class="mono abs" style="left:64px;bottom:44px;font-size:23px;white-space:nowrap">everythingwelshfootball.club · data to 9 Dec 2026</div>`;
  return title+h+foot;
};

/* ---------- chrome, texture, render ---------- */
function chrome(x){
  const {T,H,idx,total}=x,fg=x.dark?T.fieldFg:T.dark;
  return `<div class="abs" style="left:64px;top:60px;width:190px;height:172px">${x.crest(172,'transform:rotate(-5deg);transform-origin:left top')}</div>
   <div class="abs" style="right:64px;top:64px;font-size:54px;letter-spacing:-.03em;line-height:.9;color:${fg};text-align:right">2026<br>Full Time</div>
   <div class="abs mono" style="right:64px;top:196px;font-size:26px;color:${fg};border:3px solid ${fg};padding:4px 12px 2px">${String(idx).padStart(2,'0')}/${String(total).padStart(2,'0')}</div>`;
}
function texture(x,u){
  const W=1080,H=x.H;
  const defs=`<svg width="0" height="0" style="position:absolute"><defs>
  <filter id="${u}g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="4"/><feColorMatrix type="matrix" values="0 0 0 0 .1  0 0 0 0 .08  0 0 0 0 .06  1.6 0 0 0 -.62"/></filter>
  <filter id="${u}s" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="11"/><feColorMatrix type="matrix" values="0 0 0 0 .93  0 0 0 0 .90  0 0 0 0 .82  0 0 0 9 -6.55"/></filter>
  <filter id="${u}b" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".006 .01" numOctaves="3" seed="2"/><feColorMatrix type="matrix" values="0 0 0 0 .55  0 0 0 0 .45  0 0 0 0 .3  0 0 0 .9 -.32"/></filter></defs></svg>`;
  const L=(f,op,bl)=>`<svg class="grain" width="${W}" height="${H}" style="opacity:${op};mix-blend-mode:${bl};z-index:50"><rect width="${W}" height="${H}" filter="url(#${u}${f})"/></svg>`;
  return defs+L('b',.5,'multiply')+L('g',.55,'multiply')+L('s',.9,'normal');
}
function fit(root){
  const groups={};
  root.querySelectorAll('[data-fit]').forEach(el=>{
    const [mw,mf]=el.dataset.fit.split(',').map(Number);
    el.style.fontSize=mf+'px';
    let w=el.getBoundingClientRect().width/(root.getBoundingClientRect().width/1080||1);
    let fs=mf;if(w>mw)fs=Math.floor(mf*mw/w);
    el.style.fontSize=fs+'px';
    if(el.dataset.group){(groups[el.dataset.group]=groups[el.dataset.group]||[]).push([el,fs])}
  });
  Object.values(groups).forEach(g=>{const m=Math.min(...g.map(a=>a[1]));g.forEach(a=>a[0].style.fontSize=m+'px')});
}
const ORDER=['supporters','biggest_crowd','average','watched_everywhere','biggest_away','best_month','league_rank','unique_1','unique_2','summary'];
function cardList(club){return ORDER.filter(id=>club.cards.some(c=>c.id===id))}

async function renderCard(container,club,cardId,fmt){
  fmt=fmt||'feed';const story=fmt==='story',H=story?1920:1350;
  const u='yd'+(++UID)+'_';
  const T=theme(club.name),list=cardList(club),k=club.cards.find(c=>c.id===cardId);
  if(!k)throw new Error('no card '+cardId+' for '+club.name);
  const crestSrc=(YDorf.crestBase||'crests/')+(CREST[NORM(club.name)]||'');
  const x={id:s=>u+s,k,s:k.supporting||{},T,name:club.name.length>20&&club.short?club.short:club.name,H,story,club,idx:list.indexOf(cardId)+1,total:list.length,dark:false,field:null,
    get:id=>(club.cards.find(c=>c.id===id)||null),
    crest:(h,st)=>`<img class="sticker" data-crest src="${crestSrc}" style="height:${h}px;width:${Math.round(h*1.1)}px;${st||''}">`};
  const fn=cardId.startsWith('unique')?CARDS.unique:CARDS[cardId];
  const inner=fn(x);
  const root=document.createElement('div');
  root.className='yd';root.dataset.club=club.name;root.dataset.card=cardId;
  const vars={'--paper':PAPER,'--a':T.a,'--b':T.b,'--main':T.main,'--shadow':T.shadow,'--dark':T.dark,'--stampbg':T.stampbg,'--stampfg':T.stampfg};
  root.style.cssText=Object.entries(vars).map(e=>e.join(':')).join(';')+`;height:${H}px;${x.field?'background:'+x.field:''}`;
  root.innerHTML=inner+chrome(x)+texture(x,u);
  container.innerHTML='';container.appendChild(root);
  if(document.fonts&&document.fonts.load){await Promise.all([document.fonts.load('800 100px "Bricolage Grotesque"'),document.fonts.load('500 20px "Bricolage Grotesque"'),document.fonts.load('700 20px "Space Mono"')]);await document.fonts.ready}
  const imgs=[...root.querySelectorAll('img')];
  await Promise.all(imgs.map(i=>i.decode?i.decode().catch(()=>{}):0));
  /* crest boxes: size the box to the image's real aspect ratio, capped */
  imgs.forEach(i=>{if(!i.naturalWidth)return;const hgt=parseInt(i.style.height),ar=i.naturalWidth/i.naturalHeight;i.style.width=Math.round(Math.min(hgt*ar,190))+'px';i.style.height=Math.round(Math.min(hgt,190/ar))+'px'});
  fit(root);
  return root;
}
const YDorf=window.YDorf={renderCard,cardList,theme,crestBase:'crests/',CARD_ORDER:ORDER};
})();
