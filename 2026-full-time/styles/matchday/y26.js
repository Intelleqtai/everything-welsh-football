/* 2026 Full Time card system. ?club=&card=&fmt=feed|story */
const R=window.REVIEW;
const W=1080,PAPER='#F4F1EA',INKC='#0B0F1A';
let CLUB,CARD,FMT,H,LAY,SH,C,P,S,lightP,darkP,PEND,DEEP,NIGHT,LITE,PDK,SLIGHT,KITC,HOT,ORDER,UID=0,CVEL;
const Y=f=>LAY.T+f*SH;
/* ---------- colour maths ---------- */
const hx=c=>(c=c.length===4?'#'+c[1]+c[1]+c[2]+c[2]+c[3]+c[3]:c,[1,3,5]).map(i=>parseInt(c.slice(i,i+2),16));
const lum=c=>{const[r,g,b]=hx(c).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
const cr=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const mix=(c,t,p)=>{const a=hx(c),b=hx(t);return'#'+a.map((v,i)=>Math.round(v+(b[i]-v)*p).toString(16).padStart(2,'0')).join('')};
const rgba=(c,a)=>{const[r,g,b]=hx(c);return`rgba(${r},${g},${b},${a})`};
const fgFor=list=>{const O=['#FFFFFF','#0B0F1A'];let best=O[0],bm=0;for(const o of O){const m=Math.min(...list.map(l=>cr(o,l)));if(m>bm){bm=m;best=o}}return best};
const onLight=(c,bg)=>{let x=c;for(let i=0;i<50&&cr(x,bg)<4.5;i++)x=mix(x,'#000000',.06);return x};
const onDark=(c,bg)=>{let x=c;for(let i=0;i<50&&cr(x,bg)<4.5;i++)x=mix(x,'#ffffff',.06);return x};
/* ---------- club config (P primary, S secondary, kit pattern, ground coords [lat,lon]) ---------- */
const CFG={
'Penybont FC':{P:'#1D4ED8',S:'#151548',kit:'arches',hot:'#E8312A',ll:[51.505,-3.576],file:'penybont-fc.png'},
'Airbus UK Broughton':{P:'#1F46B5',S:'#FFFFFF',kit:'halves',ll:[53.17,-2.99],file:'airbus-uk-broughton-fc.svg'},
'Ammanford AFC':{P:'#171717',S:'#FFFFFF',kit:'stripes',ll:[51.79,-3.99],file:'ammanford-afc.svg'},
'Barry Town United':{P:'#F2D100',S:'#1F46B5',kit:'stripes',ll:[51.40,-3.28],file:'barry-town-united-afc-t.png'},
'Briton Ferry Llansawel':{P:'#D71920',S:'#1E8A3C',kit:'quarters',ll:[51.63,-3.82],file:'briton-ferry-llansawel-fc.svg'},
'Caernarfon Town':{P:'#F2C400',S:'#13AA83',kit:'stripes',ll:[53.14,-4.27],file:'caernarfon-town-fc.svg'},
'Cambrian United':{P:'#ADD8E6',S:'#000080',kit:'stripes',ll:[51.64,-3.46],file:'cambrian-united-fc.svg'},
'Cardiff Metropolitan University':{P:'#8B0000',S:'#000066',kit:'stripes',ll:[51.48,-3.22],file:'cardiff-met-fc.svg'},
'Colwyn Bay':{P:'#7F1734',S:'#7ACBE5',kit:'halves',ll:[53.295,-3.72],file:'colwyn-bay-fc.svg'},
"Connah's Quay Nomads":{P:'#E10600',S:'#171717',kit:'stripes',ll:[53.22,-3.05],file:'connahs-quay-nomads-fc.svg'},
'Flint Town United':{P:'#171717',S:'#FFFFFF',kit:'stripes',ll:[53.25,-3.13],file:'flint-town-united-fc.svg'},
'Haverfordwest County':{P:'#0B3FD1',S:'#FFFFFF',kit:'pin',ll:[51.80,-4.97],file:'haverfordwest-county-afc.svg'},
'Holywell Town':{P:'#E4002B',S:'#FFFFFF',kit:'stripes',ll:[53.28,-3.23],file:'holywell-town-fc.svg'},
'Llandudno FC':{P:'#171717',S:'#FFFFFF',kit:'halves',ll:[53.32,-3.83],file:'llandudno-fc-t.png'},
'The New Saints':{P:'#00843D',S:'#FFFFFF',kit:'hoops',ll:[52.87,-3.04],file:'the-new-saints-fc.svg'},
'Trefelin Boys & Girls Club':{P:'#D0202A',S:'#171717',kit:'hoops',ll:[51.65,-3.02],file:'trefelin-bgc.svg'}};
const norm=s=>s.replace(/[\u2019]/g,"'");
const cfgOf=n=>CFG[norm(n)]||CFG[Object.keys(CFG).find(k=>norm(n).startsWith(k))]||CFG['Penybont FC'];
function setup(club,card,fmt){CLUB=club;CARD=card;FMT=fmt==='story'?'story':'feed';H=FMT==='story'?1920:1350;
 LAY=FMT==='story'?{T:400,B:400,cT:262,fB:336}:{T:196,B:112,cT:56,fB:46};if(CARD!=='summary')LAY.B=FMT==='story'?340:64;SH=H-LAY.T-LAY.B;
 C=cfgOf(CLUB.name);P=C.P;S=C.S;lightP=lum(P)>.33;darkP=lum(P)<.03;PEND=lightP?mix(P,'#000000',.22):mix(P,'#02040c',.5);
 DEEP=darkP?'#14171d':mix(P,'#02040c',.62);NIGHT=darkP?'#07080b':mix(P,'#02040c',.86);LITE=onDark(mix(P,'#ffffff',lightP?0:.55),NIGHT);
 PDK=onLight(P,PAPER);SLIGHT=lum(S)>.8;KITC=(lum(S)>.8||lum(S)<.05||lum(P)>.33)?(lightP?'#000000':'#ffffff'):S;
 HOT=C.hot||(SLIGHT||lum(S)<.05?mix(P,'#ffffff',.5):S);
 ORDER=['supporters','biggest_crowd','average','watched_everywhere','biggest_away','best_month','league_rank','unique_1','unique_2','summary'].filter(id=>cardOf(id));UID++}
/* ---------- helpers ---------- */
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'],SM=MONTHS.map(m=>m.slice(0,3));
const N=v=>Math.round(v).toLocaleString('en-GB');
const D=s=>{const[y,m,d]=s.split('-').map(Number);return d+'\u00a0'+MONTHS[m-1]};
const FOOT='everythingwelshfootball.club \u00b7 data to '+(()=>{const[y,m,d]=R.through.split('-').map(Number);return d+' '+SM[m-1]+' '+y})();
const cardOf=(id,c=CLUB)=>c.cards.find(k=>k.id===id);
const ord=n=>n+(n%10==1&&n!=11?'st':n%10==2&&n!=12?'nd':n%10==3&&n!=13?'rd':'th');
const rng=(s=>()=>(s=(s*1664525+1013904223)%4294967296)/4294967296);
const CR={};            /* crest dims */
const crestSrc=f=>(window.Y26_CRESTS||'crests/')+f;
function crestImg(file,w,h,extra=''){const d=CR[file]||{w:1,h:1};const isPng=/png$/.test(file);let s=Math.min(w/d.w,h/d.h);if(isPng)s=Math.min(s,1.05);const ww=d.w*s,hh=d.h*s;return`<img src="${crestSrc(file)}" style="width:${ww}px;height:${hh}px;display:block;${extra}">`}
function wm(x,y,w,rot,op,mode='light',file=C.file,ht=false){const d=CR[file],a=d.h/d.w,h=w*a;const f=mode==='light'?'brightness(0) invert(1)':'brightness(0)';
 const mask=ht?'-webkit-mask-image:radial-gradient(circle,#000 3.8px,transparent 4.5px);-webkit-mask-size:10px 10px;':'';
 return`<div class="abs" style="left:${x-w/2}px;top:${y-h/2}px;width:${w}px;height:${h}px;transform:rotate(${rot}deg);opacity:${op};${mask}"><img src="${crestSrc(file)}" style="width:100%;height:100%;filter:${f} blur(2.5px)"></div>`}
function kit(kind,col,a,extra=''){let bg;
 if(kind==='stripes')bg=`repeating-linear-gradient(90deg,${rgba(col,a)} 0 56px,transparent 56px 112px)`;
 else if(kind==='hoops')bg=`repeating-linear-gradient(180deg,${rgba(col,a)} 0 70px,transparent 70px 140px)`;
 else if(kind==='halves')bg=`linear-gradient(90deg,transparent 50%,${rgba(col,a)} 50%)`;
 else if(kind==='pin')bg=`repeating-linear-gradient(90deg,${rgba(col,a)} 0 4px,transparent 4px 26px)`;
 else if(kind==='quarters')bg=`conic-gradient(${rgba(col,a)} 25%,transparent 0 50%,${rgba(col,a)} 0 75%,transparent 0) 0 0/300px 300px`;
 else{const sv=`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><path d="M14 120V62a32 32 0 0 1 64 0V120M30 120V64a16 16 0 0 1 32 0V120" fill="none" stroke="${col}" stroke-opacity="${a*.9}" stroke-width="6"/></svg>`;bg=`url(data:image/svg+xml,${encodeURIComponent(sv)}) 0 0/120px 120px`}
 return`<div class="abs" style="inset:0;background:${bg};${extra}"></div>`}
function stars(n,seed,col,x0=0,y0=0,x1=W,y1=H,sz=[10,26]){const r=rng(seed);let h='';for(let i=0;i<n;i++){const x=x0+r()*(x1-x0),y=y0+r()*(y1-y0),s=sz[0]+r()*(sz[1]-sz[0]);h+=`<svg class="abs" style="left:${x}px;top:${y}px;opacity:${.35+r()*.6}" width="${s}" height="${s}" viewBox="-1 -1 2 2"><path d="M0-1Q.1-.1 1 0Q.1.1 0 1Q-.1.1-1 0Q-.1-.1 0-1Z" fill="${col}"/></svg>`}return h}
function crowd(y,h,col,seed,scarf=S,sc=.5){const r=rng(seed);let s=`<svg class="abs" style="left:0;top:${y}px" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}">`;
 for(let row=0;row<4;row++){const base=h-(3-row)*h*.17,sz=22+row*7,step=sz*1.9,sh=mix(col,'#ffffff',.04*(3-row));let x=-20+r()*20;
  while(x<W+40){const jy=(r()-.5)*10,cx=x+(r()-.5)*6,cy=base-sz*2.2+jy;
   s+=`<ellipse cx="${cx}" cy="${cy+sz*1.9}" rx="${sz*1.35}" ry="${sz*1.5}" fill="${sh}"/><circle cx="${cx}" cy="${cy}" r="${sz*.62}" fill="${sh}"/>`;
   if(r()<.1*sc*2&&row<3){const w=sz*.95,ht=sz*2.2,ys=cy-sz*1.6-ht*.1;s+=`<g transform="rotate(${(r()-.5)*14} ${cx} ${cy})"><rect x="${cx-w/2}" y="${ys-ht}" width="${w}" height="${ht}" rx="3" fill="${scarf}"/><rect x="${cx-w/2}" y="${ys-ht*.66}" width="${w}" height="${ht*.2}" fill="${rgba('#ffffff',.9)}"/><rect x="${cx-w/2}" y="${ys-ht*.2}" width="${w}" height="${ht*.2}" fill="${rgba('#ffffff',.9)}"/><rect x="${cx-2}" y="${ys}" width="4" height="${sz*.9}" fill="${sh}"/></g>`}
   x+=step*(.85+r()*.3)}}
 return s+'</svg>'}
/* ---------- model (copy from approved data) ---------- */
const dispName=c=>c.name.length>=20?c.short:c.name;
function model(id,c=CLUB){const k=cardOf(id,c),s=k.supporting||{},n=dispName(c);const m={id,club:n,raw:k,s};
 if(id==='supporters'){m.pre=k.headline_prefix;m.big=N(k.headline_number);m.unit='supporters';m.sentence=`came to watch ${n} at home in 2026, across ${s.home_games} home games.`;const bc=cardOf('biggest_crowd',c);m.pill=s.includes_free_entry_event&&bc.note?`Includes ${bc.note}`:null;if(k.headline_prefix){const g=s.home_games_without_published_crowd;m.pill=`At least: ${g} home game${g>1?'s':''} had no published crowd`}}
 if(id==='biggest_crowd'){m.big=N(k.headline_number);m.unit='biggest home crowd of 2026';m.sentence=`${n} v ${s.opponent}, ${D(s.date)}.`;m.rank=s.rank_shown?s.league_game_rank:null;m.caption=m.rank?(m.rank===1?'The biggest crowd in the Cymru Premier in 2026.':`The ${ord(m.rank)} biggest crowd in the Cymru Premier in 2026.`):null;m.pill=k.note||null}
 if(id==='average'){m.big=N(k.headline_number);m.unit='per home game';m.sentence=`${n} averaged this across ${s.games} home games in 2026.`;const ev=s.includes_free_entry_event?(n==='Penybont FC'?', not counting the free-entry Big Bont Bash':', not counting the free-entry event'):'';m.caption=(s.growth_shown&&k.growth_pct>0)?`This season so far: up ${k.growth_pct}% on 2025/26${ev}.`:null}
 if(id==='watched_everywhere'){m.pre=k.headline_prefix;m.big=N(k.headline_number);m.unit=(m.pre?'at least ':'')+'people watched them play';m.sentence=`${n}, across ${s.games} games home and away.`+(s.games_without_published_crowd?` ${s.games_without_published_crowd} game${s.games_without_published_crowd>1?'s':''} had no published crowd.`:'')}
 if(id==='biggest_away'){m.big=N(k.headline_number);m.unit='biggest away crowd';m.sentence=`At ${s.opponent}, ${D(s.date)}.`}
 if(id==='best_month'){m.big=N(k.headline_number);m.unit=k.headline_unit;m.sentence=`${n}'s busiest month at home, across ${s.games} games.`}
 if(id==='league_rank'){if(k.headline_number){m.big=ord(k.headline_number);m.unit='highest average home crowd';m.sentence=`Of the ${s.clubs_ranked} clubs in 2026, at ${N(s.average)} per game.`}else{m.big='Top half';m.unit='for average home crowd';m.sentence=`Of the ${s.clubs_ranked} clubs in 2026, at ${N(s.average)} per game.`}}
 if(id.startsWith('unique')){const v=k.headline_number;m.big=Number.isInteger(v)?N(v):String(v);m.unit=k.headline_unit;m.sentence=k.copy;m.family=k.family;
  if(k.family==='growth'){m.big=v+'%';m.unit='up on last season'}
  if(k.family==='record_avg'){m.unit='best Cymru Premier average since 2019 (season so far)';m.sentence=n==='Penybont FC'?'Even without the Big Bont Bash, '+N(v)+' a game. Our best season since 2019.':`${n}'s 2026/27 home average so far is the best Cymru Premier average since 2019.`}}
 if(id==='summary'){m.pre=cardOf('supporters',c).headline_prefix;m.big=N(k.headline_number);m.unit='supporters at home in 2026';m.sentence=`${n} at home in 2026, in four numbers.`;m.tiles=[[N(s.biggest_crowd),'biggest crowd'],[N(s.average),'per home game'],[N(s.watched_everywhere),'watched them, home and away',s.at_least],[N(s.biggest_away),'biggest away crowd']]}
 return m}
/* ---------- grounds ---------- */
const GR={
 hero:()=>({css:`linear-gradient(170deg,${P} 0%,${P} 55%,${PEND} 100%)`,stops:[P,PEND]}),
 deep:()=>({css:`linear-gradient(175deg,${DEEP},${NIGHT})`,stops:[DEEP,NIGHT]}),
 paper:()=>({css:PAPER,stops:[PAPER]}),
 ink:()=>({css:`linear-gradient(175deg,${DEEP} 0%,${NIGHT} 70%)`,stops:[DEEP,NIGHT]})};
const pill=(t,fg,extra='')=>`<span class="pill" style="background:${fg==='#FFFFFF'?NIGHT:PAPER};color:${fg==='#FFFFFF'?'#fff':INKC};${extra}">${t}</span>`;
const fitH=(cls,txt,max,size,style='')=>`<div class="${cls}" data-fit="${max}" data-size="${size}" style="${style}">${txt}</div>`;
const sup=(big)=>{const mm=/^(\d+)(st|nd|rd|th)$/.exec(big);return mm?`${mm[1]}<span style="font-size:.38em;letter-spacing:-.02em;vertical-align:top;position:relative;top:.06em;margin-left:.04em">${mm[2]}</span>`:big};
/* ===== 1 supporters: turnstile counter ===== */
function c_supporters(m,fg){
 const chars=[...m.big],nd=chars.filter(c=>c!==',').length,nc=chars.length-nd;
 const cw=Math.min(200,(880-nc*46-(nd-1)*10)/nd),ch=cw*1.42;
 const cells=chars.map(c=>c===','?`<div style="width:46px;height:${ch}px;display:flex;align-items:flex-end;justify-content:center;color:#fff;font-size:${ch*.55}px;font-weight:900;padding-bottom:${ch*.02}px">,</div>`:`<div class="dc" style="width:${cw}px;height:${ch}px;font-size:${ch*.88}px;line-height:${ch*1.0}px">${c}</div>`).join('');
 const stackH=SH-(FMT==='feed'?250:40);
 const html=`
 ${kit(C.kit,KITC,.11,'-webkit-mask-image:linear-gradient(180deg,#000,transparent 80%)')}
 <div class="abs" style="left:0;top:${Y(.5)}px;font-size:700px;font-weight:900;letter-spacing:-.07em;line-height:.8;color:transparent;-webkit-text-stroke:3px ${rgba(fg,.2)};transform:translateX(150px)">2026</div>
 ${wm(30,Y(.55),1500,-14,.13,fg==='#FFFFFF'?'light':'dark',C.file,true)}
 <div class="abs" style="left:60px;top:${LAY.T}px;width:960px;height:${stackH}px;display:flex;flex-direction:column;justify-content:space-between">
  <div style="width:960px;padding:24px 40px 36px;border-radius:34px;background:linear-gradient(180deg,#434650,#181a20 14%,#0b0c0f);box-shadow:0 50px 90px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,255,255,.3),0 0 0 3px rgba(0,0,0,.25)">
   <div style="display:flex;justify-content:space-between;align-items:center;margin:0 6px 22px;color:#C9CDD6"><div class="screw"></div>${m.pre?`<div class="mono" style="font-size:30px;letter-spacing:.06em;color:#fff">At least</div>`:`<div class="mono" style="font-size:24px;letter-spacing:.06em">Through the gates, 2026</div>`}<div class="screw"></div></div>
   <div style="display:flex;gap:10px;justify-content:center">${cells}</div></div>
  <div>${fitH('h1','supporters',960,176)}<div class="sent" style="font-size:44px;margin-top:22px;max-width:900px">${m.sentence}</div></div>
  <div>${m.pill?pill(m.pill,fg):''}</div></div>
 ${crowd(H-300,300,NIGHT,7,S,.6)}`;
 return{g:GR.hero(),html}}
/* ===== 2 biggest crowd: torn ticket ===== */
function c_biggest(m,fg){
 const s=m.s,opp=cfgOf(s.opponent),th=720,top=Y(.045);
 const hdr=fgFor([P]);
 const notch=(x,y)=>`radial-gradient(circle at ${x} ${y},transparent 36px,#000 37px)`;
 const mk=[notch('960px','0'),notch('960px','100%'),notch('0','50%'),notch('100%','50%')].join(',');
 const badge=m.rank?`<div class="abs" style="left:742px;top:${top+th-40}px;width:290px;height:290px;transform:rotate(11deg);filter:drop-shadow(0 20px 30px rgba(0,0,0,.4))">
  <div style="width:100%;height:100%;border-radius:50%;background:conic-gradient(from 20deg,${PAPER},${LITE},${PAPER},${mix(HOT,'#fff',.4)},${PAPER},${LITE},${PAPER});padding:12px"><div style="width:100%;height:100%;border-radius:50%;background:${NIGHT};position:relative">
  <svg viewBox="0 0 260 260" width="266" height="266" style="position:absolute;left:0;top:0"><defs><path id="cp${UID}" d="M130 130m-100 0a100 100 0 1 1 200 0a100 100 0 1 1-200 0"/></defs><text font-family="Inter" font-weight="800" font-size="22" fill="#fff"><textPath href="#cp${UID}" startOffset="0" textLength="610" lengthAdjust="spacing">${m.rank===1?'Biggest crowd in the Cymru Premier \u00b7 2026 \u00b7':'Cymru Premier crowds \u00b7 2026 \u00b7'}</textPath></text></svg>
  <div class="num" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-48%);font-size:78px;line-height:1;color:#fff">${m.rank===1?'1st':ord(m.rank)}</div></div></div></div>`:'';
 const html=`
 <div class="abs" style="inset:0;background:conic-gradient(from 168deg at 0% -2%,transparent 0deg,${rgba('#fff',.20)} 6deg,transparent 13deg,${rgba('#fff',.14)} 22deg,transparent 30deg,transparent 360deg);"></div>
 <div class="abs" style="inset:0;background:conic-gradient(from 192deg at 100% -2%,transparent 0deg,transparent 330deg,${rgba('#fff',.14)} 338deg,transparent 346deg,${rgba('#fff',.2)} 352deg,transparent 360deg);"></div>
 ${kit(C.kit,KITC,.11,'-webkit-mask-image:linear-gradient(180deg,#000,transparent 70%)')}
 ${wm(900,Y(.9),1250,18,.14,fg==='#FFFFFF'?'light':'dark')}
 
 <div class="abs" style="left:-90px;top:${top}px;width:1260px;height:${th}px;transform:rotate(-5deg);filter:drop-shadow(0 34px 40px rgba(0,0,0,.45)) drop-shadow(0 6px 8px rgba(0,0,0,.3))">
  <div style="width:100%;height:100%;display:flex;background:${PAPER};border-radius:22px;overflow:hidden;-webkit-mask-image:${mk};-webkit-mask-composite:source-in;mask-composite:intersect">
   <div style="width:960px;position:relative;display:flex;flex-direction:column">
    <div style="height:96px;background:${P};color:${hdr};display:flex;align-items:center;justify-content:space-between;padding:0 56px 0 130px"><span class="mono" style="font-size:27px;letter-spacing:.05em">Cymru Premier \u00b7 Home \u00b7 2026</span><span class="mono" style="font-size:27px">${D(s.date)}</span></div>
    <div style="flex:1;padding:34px 40px 30px 130px;position:relative;display:flex;flex-direction:column;justify-content:space-between;color:${INKC}">
     <div style="display:flex;align-items:center;gap:34px;height:170px">${crestImg(C.file,140,170)}<span class="num" style="font-size:64px;color:${PDK}">v</span>${crestImg(opp.file,170,170)}</div>
     <div>${fitH('num',m.big,780,360,`color:${PDK}`)}</div>
     <div style="display:flex;align-items:center;gap:20px"><span style="font-size:42px;font-weight:900;letter-spacing:-.03em">${m.unit}</span></div></div>
    <div class="abs" style="right:-5px;top:96px;bottom:0;width:10px;background:radial-gradient(circle,${PAPER} 0 3px,transparent 4px) 0 0/10px 22px repeat-y;"></div></div>
   <div style="flex:1;background:${mix(PAPER,P,.1)};position:relative;border-left:4px dotted ${rgba('#000',.25)}">
    <div style="height:96px;background:${mix(P,'#000',.2)}"></div>
    <div class="mono" style="position:absolute;left:50%;top:220px;transform:translate(-50%,0) rotate(90deg);font-size:30px;letter-spacing:.2em;color:${INKC};white-space:nowrap">Admit one</div>
    <div style="position:absolute;left:44px;right:70px;bottom:56px;height:130px;background:repeating-linear-gradient(90deg,#111 0 3px,transparent 3px 7px,#111 7px 8px,transparent 8px 12px,#111 12px 16px,transparent 16px 19px)"></div></div></div></div>
 ${badge}
 <div class="abs" style="left:56px;top:${top+th+88}px;width:700px"><div class="sent" style="font-size:50px">${m.sentence}</div>${m.pill?`<div style="margin-top:26px">${pill(m.pill,fg)}</div>`:''}${(m.caption&&m.rank!==1)?`<div class="sent" style="font-size:36px;margin-top:20px">${m.caption}</div>`:''}</div>`;
 return{g:GR.hero(),html}}
/* ===== 3 average: LED dot-matrix scoreboard ===== */
const LED={'0':'01110 10001 10011 10101 11001 10001 01110','1':'00100 01100 00100 00100 00100 00100 01110','2':'01110 10001 00001 00010 00100 01000 11111','3':'11110 00001 00001 01110 00001 00001 11110','4':'00010 00110 01010 10010 11111 00010 00010','5':'11111 10000 11110 00001 00001 10001 01110','6':'00110 01000 10000 11110 10001 10001 01110','7':'11111 00001 00010 00100 01000 01000 01000','8':'01110 10001 10001 01110 10001 10001 01110','9':'01110 10001 10001 01111 00001 00010 01100',',':'00 00 00 00 00 01 10'};
function ledSvg(txt,wMax,pMax=58){const g=[...txt].map(c=>LED[c].split(' '));let cols=g.reduce((a,b)=>a+b[0].length,0)+(g.length-1);const p=Math.min(pMax,wMax/cols),w=cols*p,h=7*p;let x=0,lit='',off='';
 g.forEach(gl=>{const gw=gl[0].length;for(let r=0;r<7;r++)for(let c=0;c<gw;c++){const cx=(x+c)*p+p/2,cy=r*p+p/2;if(gl[r][c]==='1')lit+=`<circle cx="${cx}" cy="${cy}" r="${p*.37}"/>`;else off+=`<circle cx="${cx}" cy="${cy}" r="${p*.37}"/>`}x+=gw+1});
 /* blank cells between glyphs are not drawn; fill unlit across whole grid for the panel look */
 let bg='';for(let r=0;r<7;r++)for(let c=0;c<cols;c++)bg+=`<circle cx="${c*p+p/2}" cy="${r*p+p/2}" r="${p*.37}"/>`;
 return{w,h,svg:`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;overflow:visible"><defs><filter id="gl${UID}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${p*.16}"/></filter><radialGradient id="ld${UID}" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="${LITE}"/><stop offset="1" stop-color="${mix(LITE,P,.5)}"/></radialGradient></defs><g fill="${rgba('#ffffff',.07)}">${bg}</g><g fill="${LITE}" filter="url(#gl${UID})" opacity=".55">${lit}</g><g fill="url(#ld${UID})">${lit}</g></svg>`}}
function c_average(m,fg){const L=ledSvg(m.big,860),ph=L.h+150;
 const html=`
 ${wm(540,Y(.4),1300,0,.07,'light')}
 
 <div class="abs" style="left:60px;top:${LAY.T+6}px;width:960px;height:${ph}px;border-radius:30px;background:linear-gradient(180deg,#3b3e47,#15171c 12%,#0a0b0e);box-shadow:0 40px 80px rgba(0,0,0,.55),inset 0 2px 0 rgba(255,255,255,.28)">
  <div class="abs" style="left:26px;top:22px;width:16px;height:16px"><div class="screw"></div></div><div class="abs" style="right:26px;top:22px"><div class="screw"></div></div>
  <div class="mono abs" style="left:64px;top:22px;font-size:23px;letter-spacing:.08em;color:#9aa0ac">Home average \u00b7 2026</div>
  <div class="mono abs" style="right:64px;top:22px;font-size:23px;letter-spacing:.08em;color:#9aa0ac">Cymru Premier</div>
  <div class="abs" style="left:40px;right:40px;top:70px;bottom:40px;border-radius:14px;background:#050607;box-shadow:inset 0 4px 20px #000,0 0 0 2px #22252c;display:flex;align-items:center;justify-content:center">${L.svg}
   <div class="abs" style="inset:0;border-radius:14px;background:linear-gradient(160deg,rgba(255,255,255,.1),transparent 35%)"></div></div></div>
 <div class="abs" style="left:56px;top:${LAY.T+ph+54}px;width:970px">${fitH('h1','per home game',968,118)}<div class="sent" style="font-size:42px;margin-top:20px;max-width:900px">${m.sentence}</div>
  ${m.caption?`<div style="margin-top:26px">${pill(m.caption,fg,'font-size:30px;line-height:1.2;white-space:normal;border-radius:26px;padding:18px 28px;max-width:900px')}</div>`:''}</div>
 ${crowd(H-250,250,'#030406',21,S,.5)}`;
 return{g:GR.deep(),html}}
/* ===== 4 home + away: kit halves ===== */
function c_watched(m,fg){const s=m.s,awayBg=SLIGHT?PAPER:S,fa=fgFor([awayBg]),fh=fgFor([P]);
 const total=fitH('num',m.big,400,260,`color:${INKC}`);
 const disc=620,cy=Y(.55);
 const html=`
 <div class="abs" style="left:0;top:0;width:540px;height:${H}px;background:linear-gradient(165deg,${mix(P,'#fff',.1)},${P} 40%,${PEND})"></div>
 <div class="abs" style="left:540px;top:0;width:540px;height:${H}px;background:${SLIGHT?`linear-gradient(165deg,#fff,${PAPER} 60%,#E4DFD3)`:`linear-gradient(165deg,${mix(S,'#fff',.1)},${S} 40%,${mix(S,'#000',.35)})`}"></div>
 <div class="abs" style="left:0;top:0;width:540px;height:${H}px;overflow:hidden">${kit(C.kit,fh==='#FFFFFF'?'#fff':'#000',.1)}${wm(80,Y(.3),900,-12,.12,fh==='#FFFFFF'?'light':'dark')}</div>
 <div class="abs" style="left:540px;top:0;width:540px;height:${H}px;overflow:hidden">${kit(C.kit,fa==='#FFFFFF'?'#fff':'#000',.08,'transform:scaleX(-1)')}${wm(520,Y(.3),900,12,.12,fa==='#FFFFFF'?'light':'dark')}</div>
 <div class="abs" style="left:537px;top:0;width:6px;height:${H}px;background:${PAPER};box-shadow:0 0 30px rgba(0,0,0,.35)"></div>
 <div class="abs" style="left:56px;top:${Y(.04)}px;width:440px;color:${fh}"><div class="kick" style="margin-bottom:14px">${m.pre?'At least, at home':'At home'}</div>${fitH('num',N(m.s.home_total),428,200)}</div>
 <div class="abs" style="left:584px;top:${Y(.04)}px;width:440px;color:${fa};text-align:right"><div class="kick" style="margin-bottom:14px">${m.pre?'At least, away':'Away'}</div><div style="display:flex;justify-content:flex-end">${fitH('num',N(m.s.away_total),428,200)}</div></div>
 <div class="abs" style="left:${W/2-disc/2}px;top:${cy-disc/2}px;width:${disc}px;height:${disc}px;border-radius:50%;background:conic-gradient(from 0deg,${P} 0 50%,${SLIGHT?mix(P,'#000',.5):S} 0 100%);padding:16px;filter:drop-shadow(0 36px 40px rgba(0,0,0,.45))">
  <div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 35% 25%,#fff,${PAPER} 60%,#DCD6C8);display:flex;flex-direction:column;align-items:center;justify-content:center;color:${INKC};padding-bottom:12px">
   ${m.pre?`<div class="kick" style="font-size:28px;margin-bottom:18px;color:${INKC}">At least</div>`:''}${total}<div class="sent" style="font-size:46px;margin-top:26px;text-align:center;line-height:1.05">people watched<br>them play</div></div></div>
 <div class="abs" style="left:60px;width:960px;top:${H-LAY.fB-22-96}px;text-align:center">${pill(m.sentence,'#FFFFFF','font-size:32px;white-space:normal;line-height:1.2;padding:18px 30px;border-radius:30px')}</div>`;
 return{g:{css:P,stops:[P,P]},html,fgOverride:fh}}
/* ===== 5 biggest away: Wales route ===== */
const WALES=[[-3.05,53.33],[-3.12,53.26],[-3.40,53.34],[-3.60,53.31],[-3.75,53.31],[-3.86,53.35],[-3.93,53.28],[-4.12,53.24],[-4.35,53.31],[-4.55,53.42],[-4.70,53.38],[-4.62,53.28],[-4.40,53.19],[-4.27,53.12],[-4.45,53.00],[-4.76,52.79],[-4.55,52.78],[-4.40,52.88],[-4.13,52.91],[-4.11,52.84],[-4.05,52.72],[-4.05,52.54],[-4.09,52.41],[-4.35,52.21],[-4.67,52.08],[-5.07,52.02],[-5.31,51.88],[-5.25,51.74],[-5.05,51.70],[-4.70,51.66],[-4.40,51.74],[-4.20,51.67],[-4.27,51.57],[-4.05,51.57],[-3.90,51.62],[-3.78,51.57],[-3.70,51.47],[-3.50,51.40],[-3.28,51.39],[-3.15,51.45],[-2.97,51.55],[-2.78,51.58],[-2.65,51.64],[-2.70,51.82],[-2.85,52.02],[-3.10,52.25],[-3.10,52.55],[-3.00,52.75],[-3.05,52.88],[-2.95,53.00],[-2.90,53.15],[-3.02,53.25]];
const MK=340,MX0=-5.45,MY0=53.55,COS=Math.cos(52.4*Math.PI/180);
const proj=([lat,lon])=>[(lon-MX0)*COS*MK,(MY0-lat)*MK];
function c_away(m,fg){const s=m.s,A=cfgOf(s.opponent),a=proj(A.ll),h0=proj(C.ll);
 const pts=WALES.map(([lo,la])=>proj([la,lo]).map(v=>v.toFixed(1)).join(',')).join(' ');
 const mx=430,my=Y(0)-4,dx=a[0]-h0[0],dy=a[1]-h0[1];
 const route=`M${h0[0]} ${h0[1]} C ${h0[0]-dx*.9-60} ${h0[1]+dy*.35}, ${a[0]+dx*.5+40} ${a[1]-dy*.5-10}, ${a[0]} ${a[1]}`;
 const mapfg=fgFor([P]);
 const svg=`<svg class="abs" style="left:${mx}px;top:${my}px" width="620" height="780" viewBox="0 0 620 780" overflow="visible"><defs>
  <pattern id="kp${UID}" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="14" height="14" fill="${P}"/><rect width="5" height="14" fill="${rgba(mapfg==='#FFFFFF'?'#fff':'#000',.07)}"/></pattern>
  <filter id="rg${UID}"><feGaussianBlur stdDeviation="9"/></filter></defs>
  <polygon points="${pts}" transform="translate(0 22)" fill="${INKC}" opacity=".6"/>
  <polygon points="${pts}" transform="translate(0 12)" fill="${mix(P,'#000',.5)}" stroke="${mix(P,'#000',.5)}" stroke-width="10" stroke-linejoin="round"/>
  <polygon points="${pts}" fill="url(#kp${UID})" stroke="${PAPER}" stroke-width="6" stroke-linejoin="round"/>
  <path d="${route}" fill="none" stroke="${PAPER}" stroke-width="16" opacity=".7" filter="url(#rg${UID})"/>
  <path d="${route}" fill="none" stroke="${NIGHT}" stroke-width="15" stroke-linecap="round"/>
  <path d="${route}" fill="none" stroke="${PAPER}" stroke-width="7" stroke-dasharray="26 18" stroke-linecap="round"/>
  <circle cx="${h0[0]}" cy="${h0[1]}" r="17" fill="${PAPER}" stroke="${NIGHT}" stroke-width="7"/>
  <circle cx="${a[0]}" cy="${a[1]}" r="46" fill="${rgba(HOT,.35)}"/><circle cx="${a[0]}" cy="${a[1]}" r="28" fill="${PAPER}" stroke="${NIGHT}" stroke-width="8"/><circle cx="${a[0]}" cy="${a[1]}" r="11" fill="${HOT}"/></svg>`;
 const html=`
 ${wm(160,Y(.3),1100,-10,.09,'light')}
 <div class="abs" style="inset:0;background:radial-gradient(60% 40% at 75% 25%,${rgba(P,.45)},transparent)"></div>
 ${svg}
 <div class="abs mono" style="left:${mx+h0[0]+34}px;top:${my+h0[1]-12}px;font-size:25px;color:#fff;letter-spacing:.02em">${CLUB.short}</div>
 <div class="abs" style="left:56px;top:${LAY.T+6}px;width:380px"><div class="kick" style="margin-bottom:14px;opacity:.9">On the road</div><div class="sent" style="font-size:66px;line-height:1">biggest away crowd</div></div>
 <div class="abs" style="left:56px;top:${Y(.36)}px;width:400px;transform:rotate(-3deg);filter:drop-shadow(0 20px 22px rgba(0,0,0,.45))">
  <div style="background:${PAPER};border-radius:20px;padding:12px;color:${INKC}"><div style="border:6px solid ${INKC};border-radius:12px;padding:24px 26px 22px"><div class="mono" style="font-size:22px;letter-spacing:.06em;margin-bottom:12px">Away day \u2192</div>${fitH('h1',s.opponent,296,56,'line-height:1')}<div class="mono" style="font-size:26px;margin-top:14px">${D(s.date)} 2026</div></div></div>
  <div style="width:22px;height:90px;margin:0 0 0 120px;background:linear-gradient(90deg,#777,#ddd,#777)"></div></div>
 <div class="abs" style="left:56px;top:${Y(.72)}px;width:968px">${fitH('num',m.big,968,350,`color:${fg}`)}</div>`;
 return{g:GR.deep(),html}}
/* ===== 6 busiest month: calendar ===== */
function c_month(m,fg){const s=m.s,pk=MONTHS.indexOf(s.month),gap=12,cw=232,rh=Math.round(SH*.145),gx=58,gy=LAY.T,hot=fgFor([P]);let cells='';
 MONTHS.forEach((mo,i)=>{const c=i%4,r=Math.floor(i/4),d=s.all_months[mo],isP=i===pk;
  cells+=`<div class="abs" style="left:${gx+c*(cw+gap)}px;top:${gy+r*(rh+gap)}px;width:${cw}px;height:${rh}px;border-radius:20px;padding:20px 22px;${isP?`background:${P};box-shadow:0 0 0 6px ${PAPER},0 0 0 11px ${P};color:${hot};z-index:2`:`background:${d?rgba('#0B0F1A',.09):rgba('#0B0F1A',.035)};color:${d?INKC:rgba('#0B0F1A',.45)}`}"><div class="mono" style="font-size:26px;letter-spacing:.04em">${SM[i]}</div>${d&&!isP?`<div style="position:absolute;left:22px;bottom:18px;font-size:44px;font-weight:900;letter-spacing:-.04em">${N(d.average)}</div>`:''}${isP?`<div style="position:absolute;left:22px;bottom:16px;font-size:30px;font-weight:900;letter-spacing:-.02em">Busiest</div>`:''}</div>`});
 const gb=gy+3*rh+2*gap,ny=gb+Math.round(SH*.045);
 const html=`
 ${wm(900,Y(.8),1200,14,.05,'dark')}
 ${cells}
 <div class="abs" style="left:52px;top:${ny}px;width:980px;color:${INKC}">${fitH('num',m.big,900,400,`color:${PDK}`)}</div>
 <div class="abs" style="left:56px;width:968px;top:${ny+Math.round(SH*.30)+30}px;color:${INKC}">${fitH('h1',m.unit,968,66)}<div class="sent" style="font-size:38px;margin-top:18px">${m.sentence}</div></div>`;
 return{g:GR.paper(),html}}
/* ===== 7 league standing: skyline ===== */
function c_rank(m,fg){const s=m.s,r=s.average_rank||Math.ceil(s.clubs_ranked/2),t=s.clubs_ranked,bw=52,gp=10,x0=(W-(t*bw+(t-1)*gp))/2,base=H-LAY.B-8;
 let bars='';for(let i=1;i<=t;i++){const h=330-(i-1)*(230/(t-1)),mine=i===r,x=x0+(i-1)*(bw+gp);
  bars+=`<div class="abs" style="left:${x}px;top:${base-h}px;width:${bw}px;height:${h}px;border-radius:10px 10px 0 0;background:${mine?`linear-gradient(180deg,#fff,${PAPER})`:rgba(fg,.17)};${mine?`box-shadow:0 0 60px ${rgba('#fff',.6)}`:''}"></div>`;
  if(mine)bars+=`<div class="abs" style="left:${x+bw/2-38}px;top:${base-h-110}px">${crestImg(C.file,76,96,'filter:drop-shadow(0 8px 12px rgba(0,0,0,.4))')}</div>`}
 const big=sup(m.big);
 const html=`
 ${kit(C.kit,KITC,.11,'-webkit-mask-image:linear-gradient(180deg,#000,transparent 75%)')}
 ${wm(200,Y(.35),1300,12,.12,fg==='#FFFFFF'?'light':'dark')}
 <div class="abs" style="left:48px;top:${LAY.T-10}px;width:1000px">${fitH('num',big,980,m.big==='Top half'?300:470,'letter-spacing:-.07em')}</div>
 <div class="abs" style="left:56px;top:${LAY.T+(m.big==='Top half'?280:350)}px;width:968px"><div class="h1" style="font-size:64px;white-space:normal;line-height:1">${m.unit}</div><div class="sent" style="font-size:42px;margin-top:18px">${m.sentence}</div></div>
 ${bars}`;
 return{g:GR.ink(),html}}
const cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
function uText(m){const cp=(m.raw.copy||'').split(CLUB.name).join(dispName(CLUB)),tail=/^(.*?),\s+((?:the|in the)\b[^,]*)\.$/.exec(cp);let mm,g;
 const lab=tail?cap(tail[2]):'';
 if(m.family==='record_avg')return{sent:m.sentence,detail:'',label:''};
 if(m.family==='friday'&&(mm=/(\d+)% more than other days \(([\d,]+), (\d+) games\)/.exec(cp))&&(g=/\((\d+) games\)/.exec(cp)))return{sent:`Friday nights draw ${mm[1]}% more than other days.`,detail:`${g[1]} Friday games \u00b7 ${mm[2]} average on other days`,label:lab};
 if(m.family==='holiday'&&(mm=/drew [\d,]+ on average at .*? \((\d+) games\), against ([\d,]+) in term time \((\d+) games\)/.exec(cp)))return{sent:`Against ${mm[2]} in term time.`,detail:`${mm[1]} school-holiday games \u00b7 ${mm[3]} in term time`,label:lab};
 if(m.family==='bankhol'&&(mm=/watched (.*?) on August Bank Holiday Monday/.exec(cp)))return{sent:`${mm[1]}, August Bank Holiday Monday.`,detail:'',label:lab};
 if(m.family==='peak'&&(mm=/biggest crowd, ([\d,]+ v .*? on \d+ \w+), was/.exec(cp)))return{sent:`Biggest crowd: ${mm[1]}.`,detail:'Compared with their usual home crowd',label:lab};
 if(m.family==='growth')return{sent:'Home average so far in 2026/27, compared with last season.',detail:'',label:lab};
 if(tail)return{sent:tail[1]+'.',detail:'',label:lab};
 return{sent:cp,detail:'',label:''}}
/* ===== 8a unique, record: misregistered print ===== */
function c_record(m,fg){const html=`
 ${wm(780,Y(.55),1300,-8,.1,'dark')}
 <div class="abs" style="inset:0;background:radial-gradient(${rgba('#000',.22)} 1.4px,transparent 1.8px) 0 0/9px 9px;-webkit-mask-image:linear-gradient(200deg,#000,transparent 45%);opacity:.3"></div>
 <div class="abs" style="left:46px;top:${LAY.T-6}px;width:1000px"><div style="position:relative;display:inline-block">
   <div style="position:absolute;left:14px;top:14px;opacity:.95;color:${HOT}">${fitH('num',m.big,880,520,'color:'+(lum(HOT)>.5?mix(HOT,'#000',.25):HOT))}</div>
   ${fitH('num',m.big,880,520,`color:${PDK};position:relative;mix-blend-mode:multiply`)}</div></div>
 <div class="abs" style="left:56px;top:${Y(.5)}px;width:620px;color:${INKC}"><div class="mono" style="font-size:26px;letter-spacing:.06em;margin-bottom:16px">Own record</div><div style="font-size:46px;font-weight:900;letter-spacing:-.04em;line-height:1.04">${m.unit}</div></div>
 <div class="abs" style="left:700px;top:${Y(.43)}px;width:330px;height:330px;transform:rotate(11deg);filter:drop-shadow(0 20px 24px rgba(0,0,0,.35))"><div style="width:100%;height:100%;border-radius:50%;background:${P};border:8px dashed ${PAPER};outline:8px solid ${P};outline-offset:-24px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:${fgFor([P])};padding:30px">${crestImg(C.file,76,96)}<div class="h1" style="font-size:44px;margin-top:10px;white-space:normal;line-height:1">Best since 2019</div></div></div>
 <div class="abs" style="left:56px;top:${Y(.78)}px;width:900px;color:${INKC}"><div class="sent" style="font-size:50px;letter-spacing:-.035em;line-height:1.08;font-weight:900">${uText(m).sent}</div></div>`;
 return{g:GR.paper(),html}}
/* ===== 8b unique, night: floodlights ===== */
function c_night(m,fg){const pyl=(x,h)=>`<div class="abs" style="left:${x}px;top:${LAY.T+16}px;width:14px;height:${h}px;background:linear-gradient(90deg,#1a1d24,#0b0c10)"></div><div class="abs" style="left:${x-52}px;top:${LAY.T-30}px;width:118px;height:56px;border-radius:8px;background:repeating-linear-gradient(90deg,#fff 0 12px,#c9d3e6 12px 16px);box-shadow:0 0 70px 30px ${rgba('#fff',.55)}"></div>`;
 const beam=(x,ang)=>`<div class="abs" style="left:${x-260}px;top:${LAY.T}px;width:520px;height:900px;transform-origin:50% 0;transform:rotate(${ang}deg);background:linear-gradient(180deg,${rgba('#fff',.3)},transparent 90%);clip-path:polygon(44% 0,56% 0,100% 100%,0 100%)"></div>`;
 const hc=m.family==='friday';
 const html=`
 ${beam(140,-9)}${beam(940,9)}
 ${pyl(133,150)}${pyl(933,150)}
 <div class="abs" style="left:-200px;top:${Y(.2)}px;font-size:560px;font-weight:900;letter-spacing:-.07em;line-height:.8;color:transparent;-webkit-text-stroke:3px ${rgba('#fff',.16)};transform:rotate(-90deg) translate(-340px,0);transform-origin:0 0;display:${hc?'block':'none'}">Friday</div>
 ${wm(560,Y(.85),1250,0,.08,'light')}
 
 <div class="abs" style="left:56px;top:${Y(.2)}px;width:968px"><div class="kick" style="margin-bottom:14px;color:${LITE}">Only at ${CLUB.short}</div>${fitH('num',m.big,968,470,`color:${LITE}`)}
  <div class="h1" style="font-size:62px;margin-top:34px;white-space:normal;line-height:1">${m.unit}</div></div>
 <div class="abs" style="left:56px;top:${Y(.72)}px;width:900px"><div class="sent" style="font-size:46px;line-height:1.12">${uText(m).sent}</div>${uText(m).detail?`<div class="mono" style="font-size:26px;margin-top:22px;opacity:.9">${uText(m).detail}</div>`:''}${uText(m).label?`<div style="margin-top:22px">${pill(uText(m).label,'#FFFFFF','font-size:24px;font-weight:700;padding:12px 22px;white-space:normal;line-height:1.2')}</div>`:''}</div>`;
 return{g:GR.ink(),html}}
/* ===== 9 summary: programme cover ===== */
function c_summary(m,fg){const hP=fgFor([P]),pw=Math.min(250,CR[C.file].h*1.05),hb=Y(.38);
 const th=FMT==='story'?160:140;
 const tiles=m.tiles.map((t,i)=>`<div style="height:${th}px;background:${rgba('#0B0F1A',.07)};border-radius:20px;padding:16px 22px;color:${INKC};min-width:0;display:flex;flex-direction:column;justify-content:space-between">${t[2]?`<div class="mono" style="font-size:19px;line-height:1">At least</div>`:'<div style="height:0"></div>'}<div class="num" data-fit="420" data-size="${t[2]?66:82}" style="color:${PDK};padding-bottom:10px">${t[0]}</div><div class="sent" style="font-size:24px;line-height:1.1;white-space:nowrap">${t[1]}</div></div>`).join('');
 const html=`
 <div class="abs" style="left:28px;top:28px;right:28px;bottom:28px;border-radius:30px;overflow:hidden;background:${PAPER};box-shadow:0 0 0 6px ${P}">
  <div class="abs" style="left:0;right:0;top:0;height:${hb-28}px;background:linear-gradient(170deg,${P},${PEND});overflow:hidden">${kit(C.kit,KITC,.11)}${wm(900,300,1100,14,.1,hP==='#FFFFFF'?'light':'dark')}</div></div>
 <div class="abs" style="left:56px;top:${LAY.T-6}px;width:968px;color:${hP}"><div class="mono" style="font-size:24px;letter-spacing:.08em">Season review \u00b7 2026</div>${fitH('h1','2026 Full Time',968,200,'margin-top:12px')}
   <div class="sent" style="font-size:40px;margin-top:14px">${dispName(CLUB)}, at home</div></div>
 <div class="abs" style="left:${W-56-pw}px;top:${hb-pw*1.25*.5}px;filter:drop-shadow(0 16px 20px rgba(0,0,0,.35))">${crestImg(C.file,pw,pw*1.25)}</div>
 <div class="abs" style="left:56px;top:${hb+(FMT==='story'?90:36)}px;width:968px;color:${INKC}"><div style="width:700px">${m.pre?`<div class="mono" style="font-size:26px;margin-bottom:10px;color:${INKC}">At least</div>`:''}${fitH('num',m.big,690,200,`color:${PDK}`)}<div class="sent" style="font-size:36px;margin-top:30px;white-space:nowrap">supporters at home in 2026</div></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:${FMT==='story'?70:34}px">${tiles}</div></div>`;
 return{g:GR.paper(),html,chromeFg:hP}}
/* ---------- chrome + boot ---------- */
const FN={supporters:c_supporters,biggest_crowd:c_biggest,average:c_average,watched_everywhere:c_watched,biggest_away:c_away,best_month:c_month,league_rank:c_rank,summary:c_summary,
 unique_1:(m,f)=>m.family==='record_avg'?c_record(m,f):c_night(m,f),unique_2:(m,f)=>m.family==='record_avg'?c_record(m,f):c_night(m,f)};
function loadImg(f){return new Promise(r=>{if(CR[f])return r();const i=new Image();i.onload=()=>{CR[f]={w:i.naturalWidth||1,h:i.naturalHeight||1};r()};i.onerror=()=>{CR[f]={w:1,h:1};r()};i.src=crestSrc(f)})}
function fitAll(root){root.querySelectorAll('[data-fit]').forEach(el=>{const mw=+el.dataset.fit;let s=+el.dataset.size;el.style.fontSize=s+'px';const w=el.offsetWidth;if(w>mw)el.style.fontSize=(s*mw/w)+'px'})}
/* renderCard(container, clubData, cardId, fmt) -> Promise. fmt: 'feed' (1080x1350) | 'story' (1080x1920) */
async function renderCard(container,club,cardId,fmt){
 setup(club,cardId,fmt);
 const files=new Set([C.file]);ORDER.forEach(id=>{const o=cardOf(id).supporting&&cardOf(id).supporting.opponent;if(o)files.add(cfgOf(o).file)});
 await Promise.all([...files].map(loadImg));
 const fam=fontFor(club.name);await loadDisplayFont(fam);
 const m=model(cardId),out=FN[cardId](m,'#fff');
 const fg=out.fgOverride||fgFor(out.g.stops);const res=FN[cardId](m,fg);
 const cv=document.createElement('div');cv.className='y26cv';cv.style.cssText=`position:relative;width:1080px;height:${H}px;overflow:hidden;color:${fg};background:${res.g.css};--fg:${fg};--disp:${fam.css};--trk:${fam.trk};--dw:${fam.w}`;
 const idx=ORDER.indexOf(cardId)+1,tot=ORDER.length,chromeFg=res.chromeFg||fg;
 const[fy,fm,fd]=R.through.split('-').map(Number),FOOT='everythingwelshfootball.club \u00b7 data to '+fd+' '+SM[fm-1]+' '+fy;
 cv.innerHTML=res.html+`<div class="abs vig"></div><div class="abs grain"></div>
  <div class="abs" style="left:56px;top:${LAY.cT}px;z-index:9">${crestImg(C.file,96,120,'filter:drop-shadow(0 6px 10px rgba(0,0,0,.35))')}</div>
  <div class="abs lock" style="top:${LAY.cT}px;z-index:9;color:${chromeFg}">2026 <i>Full Time</i></div>
  <div class="abs cnt mono" style="top:${LAY.cT+54}px;z-index:9;color:${chromeFg}">${idx}/${tot}</div>
  ${cardId==='summary'?`<div class="abs foot mono" style="top:${H-LAY.fB-22}px;z-index:9;color:${fg}">${FOOT}</div>`:''}`;
 container.innerHTML='';container.appendChild(cv);fitAll(cv);return cv}
window.renderCard=renderCard;
/* ---- per-club display font (filled from fonts/fonts.js when present) ---- */
const FONTMAP=window.Y26_FONTS||{};
function fontFor(name){const f=FONTMAP[name]||FONTMAP[norm(name)];return f?{css:`'${f.family}',Inter,sans-serif`,w:f.weight||900,trk:f.track||'-.05em',family:f.family}:{css:'Inter,sans-serif',w:900,trk:'-.05em',family:null}}
async function loadDisplayFont(f){await document.fonts.load('900 40px Inter');await document.fonts.load('700 20px JBM');if(f.family)await document.fonts.load(`${f.w} 40px '${f.family}'`);await document.fonts.ready}
