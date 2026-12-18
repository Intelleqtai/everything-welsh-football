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
const BAD=/^(undefined|NaN|null)$/;
const esc=s=>{if(s===null||s===undefined)throw new Error('YDorf: null/undefined text');const t=String(s);if(BAD.test(t)||/NaN|undefined/.test(t))throw new Error('YDorf: bad text '+t);return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')};
const opt=v=>(v===null||v===undefined||v==='')?'':esc(v);
const cap=v=>{const t=esc(v);return t.charAt(0).toUpperCase()+t.slice(1)};
const need=(v,w)=>{if(v===null||v===undefined||(typeof v==='number'&&!isFinite(v)))throw new Error('YDorf: missing '+w);return v};
const splitPre=d=>({pre:d.prefix||'',num:need(d.value,'display.value')});
const N=v=>{if(v===null||v===undefined||!isFinite(v))throw new Error('YDorf: bad number '+v);return Math.round(v).toLocaleString('en-GB')};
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
/* Rule: every sentence, headline, unit, detail, label, comparison and note printed on a card is the review.json "display" string, verbatim. Numbers drawn as graphics come from structured fields. */
const CARDS={};
const kick=t=>`<div class="mono" style="font-size:26px;margin-bottom:20px">${esc(t).toUpperCase()}</div>`;
const tape=(t,extra='')=>t?`<div class="mono tape" style="display:inline-block;align-self:flex-start;margin-top:18px;${extra}">${cap(t)}</div>`:'';
const det=(t,mt=14)=>t?`<div class="mono" style="font-size:23px;line-height:1.35;margin-top:${mt}px;width:900px">${esc(t)}</div>`:'';

CARDS.supporters=x=>{
  const {k,T,H,story}=x,d=k.display,h=splitPre(d),sw=640,sh=760;
  const bg=`<div class="abs" style="left:400px;top:${H-730}px;transform:rotate(8deg);mix-blend-mode:multiply">${shield(sw,sh,T.shadow,x.id('sh'),.75)}</div>`;
  const body=`<div class="body" style="top:${story?330:250}px;bottom:${story?250:150}px;justify-content:flex-start">
    ${h.pre?`<div class="pill mono">${esc(h.pre)}</div>`:''}
    <div class="rel" style="margin-left:-12px"><span class="mis num" data-t="${esc(h.num)}" data-fit="975,430" style="font-size:430px">${esc(h.num)}</span></div>
    <div style="flex:1"></div>
    <div class="copy" style="width:800px;margin-bottom:36px;background:var(--paper);padding:22px 26px 20px;margin-left:-26px;border:4px solid var(--dark);font-size:42px">${esc(d.sentence)}${d.detail?`<div class="mono" style="font-size:22px;margin-top:12px;line-height:1.35">${esc(d.detail)}</div>`:''}</div></div>`;
  const scarf=`<div class="abs" style="left:-50px;top:${H-150}px;width:1180px;height:100px;transform:rotate(-1.6deg)"><div style="width:1180px;height:70px;background:repeating-linear-gradient(90deg,var(--a) 0 96px,var(--paper) 96px 112px,var(--b) 112px 160px,var(--paper) 160px 176px);mix-blend-mode:multiply"></div><div style="width:1180px;height:26px;background:repeating-linear-gradient(90deg,var(--a) 0 6px,transparent 6px 14px);opacity:.85;-webkit-mask-image:linear-gradient(#000,transparent);mask-image:linear-gradient(#000,transparent)"></div></div>`;
  return bg+body+scarf;
};

CARDS.biggest_crowd=x=>{
  const {k,s,T,name,H,story,club}=x,d=k.display,dd=dt(need(s.date,'biggest_crowd.supporting.date'));
  x.field=T.a;x.dark=true;
  const ramp=(a,b)=>Math.max(0,(b-.55)*2.2)+Math.max(0,(.3-b)*1.3);
  const fieldDots=`<div class="abs" style="left:0;top:0;width:1080px;height:${H}px;background:${T.dark};mix-blend-mode:multiply;opacity:.55;-webkit-mask-image:${dotsURI(1080,H,22,15,ramp)};mask-image:${dotsURI(1080,H,22,15,ramp)}"></div>`;
  const stampTxt=d.label?cap(d.label):cap(d.unit);
  const tw=930,th=640,mask='radial-gradient(circle 38px at 0 54%,#0000 97%,#000),radial-gradient(circle 38px at 100% 54%,#0000 97%,#000)';
  const msk=`-webkit-mask-image:${mask};mask-image:${mask};-webkit-mask-composite:source-in;mask-composite:intersect`;
  const tn=club.short&&name.length>20?club.short:name;const nsz=tn.length>20?38:44;
  const ticket=`<div class="rel" style="width:${tw}px;height:${th}px;transform:rotate(-4.5deg);margin:0 auto">
    <div class="abs" style="inset:0;left:18px;top:18px;background:${T.dark};${msk}"></div>
    <div class="abs" style="inset:0;background:#F1EADA;${msk}">
      <div class="abs" style="left:36px;top:26px;width:650px;bottom:26px;display:flex;flex-direction:column;justify-content:space-between">
        <div class="mono" style="font-size:24px;color:${T.dark}">ADMIT ONE · HOME TERRACE</div>
        <div style="margin-left:-10px"><span class="mis num" data-t="${esc(d.headline)}" data-fit="640,300" style="font-size:300px">${esc(d.headline)}</span></div>
        <div style="font-size:${nsz}px;line-height:1.05;letter-spacing:-.02em;color:${T.dark}">${esc(tn)}<br><span style="font-weight:500">v ${esc(nm(need(s.opponent,'opponent')))}</span></div>
        <div class="mono" style="font-size:23px;line-height:1.35;color:${T.dark}">${dd.day.toUpperCase()} ${dd.long.toUpperCase()}<br>${esc((club.venue||'').toUpperCase())}</div>
      </div>
      <div class="abs" style="left:712px;top:0;bottom:0;border-left:5px dashed ${T.dark}"></div>
      <div class="abs" style="left:730px;top:40px;width:200px;height:${th-80}px">
        <div class="abs" style="left:10px;top:20px">${x.crest(180,'transform:rotate(4deg)')}</div>
        <div class="mono abs" style="left:0;bottom:6px;width:100%;font-size:19px;line-height:1.3;color:${T.dark};text-align:center">${esc(d.unit).toUpperCase()}</div></div>
    </div>
    <div class="stamp abs" style="width:300px;height:300px;right:-44px;bottom:-110px;font-size:${stampTxt.length>34?30:34}px;padding:0 26px;transform:rotate(-10deg)">${stampTxt}</div>
  </div>`;
  const note=d.note?`<div class="mono tape abs" style="left:60px;top:${th+68}px;transform:rotate(2deg)">${esc(d.note)}</div>`:'';
  return fieldDots+`<div class="body" style="top:${story?460:330}px;bottom:${story?330:130}px;justify-content:flex-start"><div class="rel">${ticket}${note}</div></div>`;
};

CARDS.average=x=>{
  const {k,s,T,H,story}=x,d=k.display,ms=k.matches;
  const txt=d.headline;
  const bh=story?560:250,bw=952,gap=9,N_=ms.length,w=(bw-gap*(N_-1))/N_,mx=Math.max(...ms.map(m=>m.attendance));
  let bars='';ms.forEach((m,i)=>{const hh=m.attendance/mx*bh,hot=m.special_event;bars+=`<div class="abs" style="left:${i*(w+gap)}px;top:${bh-hh}px;width:${w}px;height:${hh}px;background:${hot?T.shadow:T.main};mix-blend-mode:multiply"></div>`});
  const ay=bh-need(s.average,'average')/mx*bh;
  const ev=ms.find(m=>m.special_event);
  const numHT=dotsURI(960,470,14,15,(a,b)=>1.25-b*.85,T.main);
  return `<div class="body" style="top:${story?300:236}px;bottom:${story?130:110}px;justify-content:flex-start">
    <div class="rel" style="margin-left:-8px;width:1000px"><span class="num abs" data-fit="960,600" style="font-size:600px;left:20px;top:16px;color:${T.shadow}">${esc(txt)}</span><span class="num" data-fit="960,600" style="position:relative;display:inline-block;padding:.14em 0 .08em;margin:-.14em 0 -.08em;font-size:600px;color:transparent;-webkit-text-fill-color:transparent;background-image:${numHT};background-size:100% 100%;-webkit-background-clip:text;background-clip:text">${esc(txt)}</span></div>
    <div class="copy" style="margin-top:30px"><b>${esc(d.unit)}</b></div>
    <div style="flex:1"></div>
    <div class="rel" style="width:${bw}px;height:${bh}px;margin-bottom:52px">${bars}
      <div class="abs" style="left:-20px;right:-20px;top:${ay}px;border-top:4px dashed ${T.dark}"></div>
      <div class="abs mono" style="right:0;top:${ay-42}px;font-size:23px;background:var(--paper);padding:2px 8px;color:${T.dark}">avg ${esc(d.headline)}</div>
      <div class="abs" style="left:0;right:0;top:${bh}px;border-top:5px solid ${T.dark}"></div>
      <div class="abs mono" style="left:0;top:${bh+14}px;font-size:22px;color:${T.dark};white-space:nowrap">each bar is a home game in 2026${ev?' · tall bar: '+esc(ev.special_event):''}</div></div>
    ${d.comparison?`<div class="small" style="width:900px;margin-top:14px"><b>${cap(d.comparison)}</b></div>`:''}
    ${det(d.detail,10)}
  </div>`;
};

CARDS.watched_everywhere=x=>{
  const {k,s,T,H,story}=x,d=k.display,h=splitPre(d);
  for(const f of ['home_value','away_value'])need(d[f],'display.'+f);
  const cd=500,ov=120;
  const circ=(left,bg)=>`<div class="abs" style="left:${left}px;top:0;width:${cd}px;height:${cd}px;border-radius:50%;background:${bg};mix-blend-mode:multiply"></div>`;
  const side=(left,fg,label,val,al)=>`<div class="abs" style="left:${left}px;top:0;width:${cd}px;height:${cd}px;display:flex;flex-direction:column;justify-content:center;align-items:${al};color:${fg};padding:0 60px"><div class="mono" style="font-size:25px;margin-bottom:12px">${label}</div><span class="num" data-fit="${cd-ov-80},150" style="font-size:150px;display:inline-block">${esc(val)}</span></div>`;
  return `<div class="body" style="top:${story?330:250}px;bottom:${story?200:190}px;justify-content:flex-start">
   ${h.pre?`<div class="pill mono">${esc(h.pre)}</div>`:''}
   <div style="margin-left:-6px"><span class="mis num" data-t="${esc(h.num)}" data-fit="960,330" style="font-size:330px">${esc(h.num)}</span></div>
   <div class="copy" style="margin-top:30px;width:900px;font-size:40px">${esc(d.sentence)}</div>
   <div style="flex:1"></div>
   <div class="rel" style="width:952px;height:${cd}px;flex:none">${circ(0,T.a)}${circ(952-cd,T.b)}
     ${side(0,T.fieldFg,d.home_prefix?'HOME · '+esc(d.home_prefix).toUpperCase():'HOME',d.home_value,'flex-start')}
     ${side(952-cd,T.stampfg,d.away_prefix?'AWAY · '+esc(d.away_prefix).toUpperCase():'AWAY',d.away_value,'flex-end')}</div>
   ${det(d.detail,22)}</div>`;
};

CARDS.biggest_away=x=>{
  const {k,s,T,H,story}=x,d=k.display,dd=dt(need(s.date,'date')),opp=nm(need(s.opponent,'opponent'));
  const shape='polygon(16% 0,84% 0,100% 12%,100% 100%,0 100%,0 12%)';
  const tag=`<div class="rel" style="width:400px;height:430px;margin-left:auto;margin-right:30px;transform:rotate(6deg)">
    <div class="abs" style="inset:0;left:14px;top:14px;background:${T.dark};clip-path:${shape}"></div>
    <div class="abs" style="inset:0;background:${T.a};color:${T.fieldFg};clip-path:${shape};padding:78px 30px 24px;display:flex;flex-direction:column;justify-content:space-between">
      <div class="abs" style="left:50%;top:30px;width:34px;height:34px;margin-left:-17px;border-radius:50%;background:var(--paper)"></div>
      <div class="mono" style="font-size:26px">AWAY DAY</div>
      <div style="font-size:${opp.length>20?42:54}px;line-height:1;letter-spacing:-.025em">at<br>${esc(opp)}</div>
      <div class="mono" style="font-size:23px;line-height:1.3">${dd.day.toUpperCase()}<br>${dd.long.toUpperCase()}</div></div>
    <div class="abs" style="left:50%;top:-36px;width:6px;height:58px;margin-left:-3px;background:${T.dark}"></div></div>`;
  return `<div class="body" style="top:${story?330:290}px;bottom:${story?150:120}px;justify-content:flex-start">
    <div style="padding-top:30px">${tag}</div><div style="flex:1"></div>
    <div style="margin-left:-6px"><span class="mis num" data-t="${esc(d.headline)}" data-fit="960,360" style="font-size:360px">${esc(d.headline)}</span></div>
    <div class="copy" style="margin-top:36px;width:940px;font-size:40px">${esc(d.sentence)}${d.detail?` <b>${esc(d.detail)}</b>`:''}</div>${d.note?tape(d.note):''}</div>`;
};

CARDS.best_month=x=>{
  const {k,s,T,H,story}=x,d=k.display,mon=need(s.month,'month'),all=s.all_months||{};
  const SM=['J','F','M','A','M','J','J','A','S','O','N','D'];
  const vals=MONTHS.map(m=>all[m]?all[m].average:0),mx=Math.max(...vals,1);
  let strip='';MONTHS.forEach((m,i)=>{const v=vals[i],hh=v?Math.max(10,v/mx*130):0,best=m===mon;strip+=`<div style="width:64px;height:170px;position:relative"><div class="abs" style="left:6px;right:6px;bottom:30px;height:${hh}px;background:${best?T.main:T.shadow};mix-blend-mode:multiply"></div><div class="mono abs" style="left:0;right:0;bottom:0;text-align:center;font-size:22px;color:${T.dark};${best?'':'opacity:.6'}">${SM[i]}</div></div>`});
  const sheet=`<div class="rel" style="width:900px;margin:0 auto;transform:rotate(2.2deg)">
    <div class="abs" style="inset:0;left:20px;top:20px;background:${T.shadow};mix-blend-mode:multiply"></div>
    <div class="rel" style="background:#F1EADA;border:6px solid ${T.dark}">
      <div style="background:${T.a};color:${T.fieldFg};padding:26px 36px 20px;display:flex;justify-content:space-between;align-items:center;gap:20px;height:210px;overflow:hidden"><span class="num" data-fit="640,160" style="font-size:160px;line-height:1">${esc(mon)}</span><span class="mono" style="font-size:24px;text-align:right;line-height:1.4">BUSIEST<br>HOME<br>MONTH</span></div>
      <div style="padding:28px 36px 0"><span class="mis num" data-t="${esc(d.headline)}" data-fit="820,340" style="font-size:340px">${esc(d.headline)}</span></div>
      <div style="padding:30px 36px 0;font-size:40px;line-height:1.1;letter-spacing:-.02em"><b>${esc(d.unit)}</b></div>
      ${d.detail?`<div class="mono" style="padding:10px 36px 0;font-size:23px">${esc(d.detail)}</div>`:''}
      <div style="display:flex;justify-content:space-between;padding:30px 36px 28px;border-top:4px dashed ${T.dark};margin:30px 0 0">${strip}</div>
    </div></div>`;
  return `<div class="body" style="top:${story?300:292}px;bottom:${story?170:120}px">${sheet}<div class="copy" style="margin-top:48px;font-size:38px">${esc(d.sentence)}</div></div>`;
};

CARDS.league_rank=x=>{
  const {k,s,T,H,story}=x,d=k.display;
  const cnt=16;let mode,idx=null;
  if(s.rank_number_displayable){mode='rank';idx=need(s.rank,'rank')-1}
  else if(s.rank!=null&&s.rank_of){mode='half'}
  else mode='all';
  let pips='';
  for(let i=0;i<cnt;i++){
    const hh=60+(cnt-1-i)*(story?30:17);let col=T.main,op=1;
    if(mode==='rank'){col=i===idx?T.main:T.shadow;op=i===idx?1:.5}
    else if(mode==='half'){const inHalf=i<cnt/2;col=inHalf?T.main:T.shadow;op=inHalf?1:.5}
    pips+=`<div style="width:50px;height:${hh}px;background:${col};opacity:${op};mix-blend-mode:multiply"></div>`;
  }
  const big=d.value;
  return `<div class="body" style="top:${story?300:250}px;bottom:${story?140:110}px;justify-content:flex-start">
    ${mode==='all'?'':kick(d.unit)}${d.prefix?`<div class="pill mono">${esc(d.prefix)}</div>`:''}
    <div style="margin-left:-8px"><span class="mis num" data-t="${esc(big)}" data-fit="980,${mode==='half'?330:440}" style="font-size:440px">${esc(big)}</span></div>
    ${mode==='all'?`<div class="copy" style="margin-top:26px;width:920px;font-size:44px"><b>${esc(d.unit)}</b></div>`:''}
    <div class="copy" style="margin-top:34px;width:920px;font-size:42px">${esc(d.sentence)}</div>
    ${mode==='all'?'':det(d.detail,14)}
    <div style="flex:1;min-height:40px"></div>
    <div style="display:flex;align-items:flex-end;justify-content:space-between;width:952px;border-bottom:5px solid ${T.dark}">${pips}</div>
  </div>`;
};

CARDS.unique=x=>{
  const {k,s,T,H,story}=x,f=k.family,d=k.display;
  const top=story?300:250,bot=story?150:130;
  const wrap=inner=>`<div class="body" style="top:${top}px;bottom:${bot}px;justify-content:flex-start">${inner}</div>`;
  const big=(t,fs)=>`<div style="margin-left:-8px"><span class="mis num" data-t="${esc(t)}" data-fit="980,${fs}" style="font-size:${fs}px">${esc(t)}</span></div>`;
  const cp=(t,mt=40,fs=44)=>`<div class="copy" style="margin-top:${mt}px;width:920px;font-size:${fs}px">${esc(t)}</div>`;
  const bars2=(l1,v1,l2,v2,stampTxt)=>{
    const bh=story?560:300,mx=Math.max(v1,v2),h1=Math.round(bh*v1/mx),h2=Math.round(bh*v2/mx);
    return `<div style="display:flex;align-items:flex-end;gap:30px;height:${bh}px"><div style="width:290px;height:${h1}px;background:${T.shadow};mix-blend-mode:multiply;position:relative"><div class="mono abs" style="left:14px;top:12px;font-size:23px;line-height:1.3;color:${textOn(T.shadow)}">${l1}<br>${N(v1)}</div></div><div style="width:290px;height:${h2}px;background:${T.main};mix-blend-mode:multiply;position:relative"><div class="mono abs" style="left:14px;top:12px;font-size:23px;line-height:1.3;color:${textOn(T.main)}">${l2}<br>${N(v2)}</div></div>${stampTxt?`<div class="stamp" style="width:270px;height:270px;font-size:${stampTxt.length>26?28:34}px;padding:0 24px;align-self:flex-start;transform:rotate(-9deg);margin-left:auto">${stampTxt}</div>`:''}</div><div style="border-top:5px solid ${T.dark};width:952px"></div>`};
  const foot=`${tape(d.label)}${det(d.detail,16)}`;
  if(f==='record_avg'){
    return wrap(`${kick(d.unit)}${big(d.headline,380)}${cp(d.sentence,30,40)}<div style="flex:1"></div>${bars2('PREVIOUS BEST',need(s.previous_best_average,'previous_best_average'),'SEASON SO FAR',need(s.season_so_far_average,'season_so_far_average'),d.comparison?cap(d.comparison):'')}${foot}`);
  }
  if(f==='growth'){
    return wrap(`${kick(d.unit)}${big(d.headline,380)}${cp(d.sentence,30,40)}<div style="flex:1"></div>${bars2('2025/26',need(s.last_season_average,'last_season_average'),'2026/27 SO FAR',need(s.season_so_far_average,'season_so_far_average'),d.comparison?cap(d.comparison):'')}${foot}`);
  }
  if(/^run\d+$/.test(f)){
    const n=need(s.run_length,'run_length');let tk='';
    for(let i=0;i<n;i++)tk+=`<div style="width:172px;height:140px;background:${i%2?T.shadow:T.main};mix-blend-mode:multiply;position:relative;-webkit-mask-image:radial-gradient(circle 14px at 0 50%,#0000 97%,#000),radial-gradient(circle 14px at 100% 50%,#0000 97%,#000);-webkit-mask-composite:source-in;mask-image:radial-gradient(circle 14px at 0 50%,#0000 97%,#000),radial-gradient(circle 14px at 100% 50%,#0000 97%,#000);mask-composite:intersect"><div class="mono abs" style="left:14px;top:12px;font-size:22px;color:${textOn(i%2?T.shadow:T.main)}">${i+1}</div></div>`;
    return wrap(`${big(d.headline,460)}${cp(d.unit,20,52)}<div style="flex:1"></div><div style="display:flex;flex-wrap:wrap;gap:14px;width:952px">${tk}</div>${cp(d.sentence,26,36)}${foot}`);
  }
  if(f==='holiday'||f==='friday'){
    const a=f==='holiday'?['SCHOOL HOLIDAYS',s.holiday_average,'TERM TIME',s.term_time_average]:['FRIDAY NIGHTS',s.friday_average,'OTHER DAYS',s.other_days_average];
    return wrap(`${big(d.headline,400)}${cp(d.unit,22,48)}<div style="flex:1"></div>${bars2(a[2],need(a[3],f+' other average'),a[0],need(a[1],f+' average'),d.comparison?cap(d.comparison):'')}${cp(d.sentence,26,34)}${foot}`);
  }
  if(f==='bankhol'){
    let fl='';const cnt=11;
    for(let i=0;i<cnt;i++){const xx=i*100,yy=Math.pow((i-(cnt-1)/2)/((cnt-1)/2),2)*60;fl+=`<polygon points="${xx+8},${yy} ${xx+92},${yy} ${xx+50},${yy+100}" fill="${i%2?T.shadow:T.main}" style="mix-blend-mode:multiply"/>`}
    const bunt=`<svg class="abs" width="1080" height="260" style="left:0;top:${top-30}px" viewBox="-20 -10 1100 260"><path d="M0 0 Q550 90 1080 0" fill="none" stroke="${T.dark}" stroke-width="4" transform="translate(0,40)"/>${fl}</svg>`;
    return bunt+wrap(`<div style="height:170px"></div>${big(d.headline,400)}${cp(d.unit,26,48)}${cp(d.sentence,30,36)}<div style="flex:1"></div>${foot}`);
  }
  if(f==='peak'){
    const pk=need(s.biggest_crowd,'biggest_crowd'),own=need(s.own_average,'own_average'),mult=need(s.multiple,'multiple'),D1=story?700:480,D2=Math.round(D1/Math.sqrt(mult));
    const cir=`<div class="rel" style="width:${D1}px;height:${D1}px;margin:0 auto"><div class="abs" style="left:0;top:0;width:${D1}px;height:${D1}px;border-radius:50%;background:${T.main};mix-blend-mode:multiply"></div><div class="abs" style="left:${(D1-D2)/2}px;bottom:0;width:${D2}px;height:${D2}px;border-radius:50%;background:${T.shadow}"></div><div class="mono abs" style="left:0;right:0;top:${D1*.08}px;text-align:center;font-size:28px;color:${textOn(T.main)};line-height:1.35">BIGGEST CROWD<br><span style="font-size:58px;font-family:'Bricolage Grotesque';font-weight:800;letter-spacing:-.03em">${N(pk)}</span></div><div class="mono abs" style="left:${(D1-D2)/2}px;width:${D2}px;bottom:${D2*.2}px;text-align:center;font-size:24px;color:${textOn(T.shadow)};line-height:1.35">USUAL CROWD<br><span style="font-size:46px;font-family:'Bricolage Grotesque';font-weight:800;letter-spacing:-.03em">${N(own)}</span></div></div>`;
    return wrap(`${big(d.headline,300)}${cp(d.unit,10,44)}${cp(d.sentence,18,34)}<div style="flex:1"></div>${cir}${foot}`);
  }
  throw new Error('YDorf: unknown unique family '+f);
};

CARDS.summary=x=>{
  const {k,T,H,story,club}=x,g=id=>{const c=x.get(id);if(!c)throw new Error('YDorf: summary needs '+id);return c};
  const sup=g('supporters').display,bc=g('biggest_crowd'),av=g('average').display,wa=g('watched_everywhere').display;
  const top=story?330:292,gy=top+118,rh=story?330:288;
  const name=club.name,tsz=Math.min(84,Math.floor(952/(name.length*.52)));
  const title=`<div class="abs" style="left:64px;top:${top-50}px;width:952px"><div style="font-size:${tsz}px;letter-spacing:-.04em;line-height:.92;white-space:nowrap">${esc(name)}</div><div class="mono" style="font-size:27px;margin-top:14px">THE CROWD, 2026</div></div>`;
  const cell=(l,t,w,h,bg,fg,hd,fs,lab,extra='')=>{const p=splitPre(hd);return `<div class="abs" style="left:${l}px;top:${t}px;width:${w}px;height:${h}px;border:6px solid ${T.dark};background:${bg};color:${fg};overflow:hidden">${extra}<div style="position:absolute;left:22px;top:0;right:12px;bottom:70px;display:flex;flex-direction:column;justify-content:center;white-space:nowrap">${p.pre?`<div class="mono" style="font-size:24px;margin-bottom:6px">${esc(p.pre).toUpperCase()}</div>`:''}<span class="num" data-fit="${w-60},${fs}" style="font-size:${fs}px;display:inline-block;color:${fg}">${esc(p.num)}</span></div><div style="position:absolute;left:24px;bottom:14px;right:16px;font-size:28px;font-weight:500;line-height:1.1;letter-spacing:-.01em">${lab}</div></div>`};
  const sh1=`<div class="abs" style="right:34px;top:30px">${shield(150,185,'#F7F2E6',x.id('sx'),.8)}</div>`;
  let h='';
  h+=cell(64,gy,952,rh,T.a,T.fieldFg,sup,200,`<b>${esc(sup.unit)}</b>`,sh1);
  h+=cell(64,gy+rh-6,472,rh,'#F1EADA',T.dark,bc.display,130,`${esc(bc.display.unit)}<br>v ${esc(nm(need(bc.supporting.opponent,'opponent')))}`);
  h+=cell(530,gy+rh-6,486,rh,T.b,T.stampfg,av,150,esc(av.unit));
  h+=cell(64,gy+rh*2-12,952,rh,T.dark,'#F7F2E6',wa,190,esc(wa.unit));
  const foot=`<div class="mono abs" style="left:64px;bottom:44px;font-size:23px;white-space:nowrap">everythingwelshfootball.club · data to 9 Dec 2026</div>`;
  return title+h+foot;
};

/* ---------- chrome, texture, render ---------- */
function chrome(x){
  const {T,H,idx,total}=x,fg=x.dark?T.fieldFg:T.dark;
  return `<div class="abs" style="left:64px;top:60px;width:190px;height:172px">${x.crest(172,'transform:rotate(-5deg);transform-origin:left top')}</div>
   <div class="abs" style="right:${x.dark?52:64}px;top:${x.dark?52:64}px;font-size:54px;letter-spacing:-.03em;line-height:.9;color:${x.dark?T.dark:fg};text-align:right;${x.dark?'background:#F1EADA;padding:12px 14px 10px':''}">2026<br>Full Time</div>
   <div class="abs mono" style="right:${x.dark?52:64}px;top:${x.dark?224:196}px;font-size:26px;color:${x.dark?T.dark:fg};border:3px solid ${x.dark?T.dark:fg};padding:4px 12px 2px;${x.dark?'background:#F1EADA':''}">${String(idx).padStart(2,'0')}/${String(total).padStart(2,'0')}</div>`;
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
  const x={id:s=>u+s,k,s:k.supporting||{},T,name:club.name,H,story,club,idx:list.indexOf(cardId)+1,total:list.length,dark:false,field:null,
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
  if(/undefined|NaN|\bnull\b/.test(root.textContent))throw new Error('YDorf: bad text rendered in '+club.name+' '+cardId);
  return root;
}
const YDorf=window.YDorf={renderCard,cardList,theme,crestBase:'crests/',CARD_ORDER:ORDER};
})();
