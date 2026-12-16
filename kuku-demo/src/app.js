{
'use strict';
const $=s=>document.querySelector(s);
const stage=$('#stage'),cv=$('#gl'),live=$('#live'),shadowEl=$('#shadow'),tabs=$('#tabs'),rec=$('#rec'),hint=$('#hint'),table=$('#table'),note=$('#note'),snd=$('#snd');
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const SAFARI=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium|CriOS|Edg|FxiOS|Android/.test(navigator.userAgent);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const raf2=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));

/* ---------- layout (fixed once; a height change from the browser bar does not rebuild anything) ---------- */
// preview only: font variant ?f=a|b|c|d (masthead + headings)
const FV=(/^[abcd]$/.exec(new URLSearchParams(location.search).get('f')||'')||['a'])[0],FAM={a:'Yeseva One',b:'Prata',c:'Old Standard TT',d:'Brygada 1918'};
if(!/[?&]f=/.test(location.search))$('#fsw').remove();
document.querySelectorAll('#fsw a').forEach(a=>{a.classList.toggle('on',a.dataset.f===FV);a.href='?f='+a.dataset.f+location.hash;a.addEventListener('click',e=>{e.preventDefault();location.href='?f='+a.dataset.f+location.hash})});
const VW=innerWidth,VH=innerHeight,D=VW>=900&&VW/VH>1.1,DPR=Math.min(2,devicePixelRatio||1);
document.body.classList.add(D?'d':'m');
let PW,PH,OX,OY; // page size; OX,OY = spine top (desktop) / page top-left (phone)
if(D){PH=Math.min(VH-80,860);PW=Math.round(Math.min(PH*.7,(VW-300)/2));PH=Math.round(Math.min(PH,PW/.68));
 const BX=Math.max(24,Math.round((VW-2*PW-240)/2));OX=BX+PW;OY=Math.round((VH-PH)/2)}
else{PW=Math.round(VW*.9);PH=Math.round(PW/.7);const maxH=VH-150;if(PH>maxH){PH=maxH;PW=Math.round(PH*.7)}
 OX=Math.round((VW-PW)/2);OY=Math.max(16,Math.round((VH-PH-112)/2))}
// snap page box to whole device pixels (e.g. Windows 125%: steps of 4 css px), so the texture and the live page match pixel for pixel
{let g=1;while(g<8&&Math.abs(g*DPR-Math.round(g*DPR))>.01)g++;const sn=v=>Math.round(v/g)*g;
 if(D){const B=OX-PW;PW=sn(PW);PH=sn(PH);OX=sn(B)+PW}else{PW=sn(PW);PH=sn(PH);OX=sn(OX)}OY=sn(OY)}
const pgw=[...live.querySelectorAll('.pgw')],N=pgw.length;
const maxS=D?Math.floor(N/2):N-1;
const front=k=>D?2*k:k, back=k=>D?(2*k+1<N?2*k+1:-1):-1;
const sOf=n=>Math.min(maxS,D?Math.floor(n/2):n-1);          // content page 1..N -> state
const nOf=s=>D?(s===0?1:2*s):s+1;                             // state -> page number shown in the hash

stage.style.width=VW+'px';stage.style.height=VH+'px';
stage.style.transformOrigin=`${D?OX:OX+PW/2}px ${OY+PH/2}px`;
cv.style.width=VW+'px';cv.style.height=VH+'px';cv.width=Math.round(VW*DPR);cv.height=Math.round(VH*DPR);
const LX=D?OX-PW:OX;live.style.left=LX+'px';live.style.top=OY+'px';live.style.width=(D?2*PW:PW)+'px';live.style.height=PH+'px';
const short=D?'':(PH<540?' h740':'')+(PH<480?' h680':'');
pgw.forEach(w=>{w.className='kk pgw '+(D?'d':'m')+short+' f-'+FV;w.style.width=PW+'px';w.style.height=PH+'px';w.style.setProperty('--vh',(VH/100).toFixed(2)+'px');w.style.setProperty('--vw',(VW/100).toFixed(2)+'px')});
// spine shading over the live pages = the same smoothstep the shader applies
const spn=[];if(D){const st=[];for(let k=0;k<=8;k++){const t=k/8,sm=t*t*(3-2*t);st.push(`rgba(0,0,0,${(.28*(1-sm)).toFixed(4)}) ${(t*9).toFixed(2)}%`)}
 for(const side of [0,1]){const e=document.createElement('div');e.className='spn';e.style.width=PW+'px';e.style.left=side?PW+'px':'0';e.style.background=`linear-gradient(${side?'to right':'to left'},${st.join(',')})`;live.appendChild(e);spn.push(e)}}
// table props
if(D){tabs.style.left=(OX+PW)+'px';tabs.style.top=Math.round(OY+PH*.08)+'px';rec.style.left=(OX+PW-30)+'px';rec.style.top=Math.round(OY+PH*.82)+'px';
 note.style.left=(OX+PW+52)+'px';note.style.top=Math.round(OY+PH*.42)+'px';note.style.setProperty('--rot','7deg')}
else{const rw=Math.round(Math.min(VW*.5,210));rec.style.width=rw+'px';rec.style.left=(OX+PW-rw)+'px';
 rec.style.top=Math.round(Math.min(VH-56-28,OY+PH+Math.max(22,(VH-OY-PH-56)/2-6)))+'px';
 note.style.left=Math.round(OX+PW*.04)+'px';note.style.top=(OY+PH-16)+'px';note.style.setProperty('--rot','-9deg')}

/* ---------- page details that need measuring ---------- */
function bars(svg){let x=0,h='';const seed=[2,1,1,3,1,2,2,1,1,1,3,2,1,2,1,1,2,3,1,1,2,1,3,1,1,2,1,1,2,2];for(let i=0;i<seed.length&&x<68;i++){const w=seed[i]*1.05;if(i%2===0)h+=`<rect x="${x.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="28" fill="#111"/>`;x+=w+.85}svg.innerHTML=h}
document.querySelectorAll('.bars').forEach(bars);
function fitMast(){const w=pgw[0],m=w.querySelector('.mast'),mk=m.querySelector('i');m.style.fontSize='100px';
 const fs=Math.floor(100*PW*.92/m.scrollWidth);m.style.fontSize=fs+'px';
 const sc=Math.max(PW/900,PH/1200),oy=(PH-1200*sc)*.3,Y=(oy+472*sc-PH/2)*1.04+PH/2;m.style.top=Math.round(Y-mk.offsetTop)+'px'}
// coupon
const dn=['Нд','Пн','Вт','Ср','Чт','Пт','Сб'],td=new Date(),opts=[];
for(let i=1;i<=(D?4:3);i++){const d=new Date(td);d.setDate(td.getDate()+i);opts.push(`${dn[d.getDay()]} ${d.getDate()}.${String(d.getMonth()+1).padStart(2,'0')}`)}opts.push('Інший день');
const days=document.querySelector('.days');days.innerHTML=opts.map((o,i)=>`<button type="button" aria-pressed="${i===0}">${o}</button>`).join('');
const CPN=pgw.findIndex(w=>w.querySelector('form'));
days.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;days.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));dirty(CPN)});
const form=document.querySelector('form');
form.addEventListener('submit',e=>{e.preventDefault();let bad=null;
 ['name','contact'].forEach(k=>{const x=form.elements[k],v=x.value.trim().length<2;x.style.borderBottomColor=v?'#d3121b':'';if(v&&!bad)bad=x});
 if(bad){bad.focus();dirty(CPN);return}form.closest('.coupon').classList.add('sent');dirty(CPN)});
form.addEventListener('input',()=>dirty(CPN));
document.querySelectorAll('img').forEach(i=>i.draggable=false);
document.addEventListener('dragstart',e=>e.preventDefault());

/* ---------- page images: phone size or desktop size, WebP ---------- */
const IMV=D?'d':'m';
const imgs=[...live.querySelectorAll('img[data-im]')];
imgs.forEach(i=>{i.src=`im/${i.dataset.im}-${IMV}.webp`});
const DATA={};
const toData=url=>fetch(url).then(r=>r.blob()).then(b=>new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=rej;f.readAsDataURL(b)}));

/* ---------- snapshots: each page is drawn by the browser itself (SVG foreignObject with embedded fonts and photos) ---------- */
let FONTCSS='';
const PCSS=document.getElementById('pcss').textContent.replace(/@font-face\{[^}]*\}/g,'');
async function buildFontCSS(){const src=document.styleSheets[0];let css='';const jobs=[];
 for(const r of src.cssRules){if(!(r instanceof CSSFontFaceRule))continue;const fam=r.style.getPropertyValue('font-family');if(/Caveat/.test(fam))continue;if(!new RegExp('Piazzolla|Oswald|'+FAM[FV]).test(fam))continue;
  const m=/url\("?([^")]+)"?\)/.exec(r.style.getPropertyValue('src'));if(!m)continue;
  jobs.push(toData(m[1]).then(d=>{css+=`@font-face{font-family:${fam};font-style:${r.style.getPropertyValue('font-style')};font-weight:${r.style.getPropertyValue('font-weight')};src:url(${d}) format('woff2');unicode-range:${r.style.getPropertyValue('unicode-range')}}`}))}
 await Promise.all(jobs);FONTCSS=css}
function svgOf(i){const w=pgw[i],c=w.cloneNode(true);c.classList.remove('fade','on');c.style.position='relative';c.style.left='0';c.style.top='0';c.style.clipPath='';
 c.querySelectorAll('img[data-im]').forEach(im=>im.setAttribute('src',DATA[im.dataset.im]||''));
 const si=w.querySelectorAll('input'),di=c.querySelectorAll('input');si.forEach((s,k)=>{di[k].setAttribute('value',s.value);di[k].removeAttribute('autofocus')});
 const xml=new XMLSerializer().serializeToString(c);
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}"><foreignObject x="0" y="0" width="${PW}" height="${PH}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${PW}px;height:${PH}px;margin:0;padding:0;position:relative;overflow:hidden"><style>${FONTCSS}${PCSS}</style>${xml.replace(/^<div /,'<div ')}</div></foreignObject></svg>`}
const TW=Math.round(PW*DPR),TH=Math.round(PH*DPR);
async function rasterize(i){const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgOf(i));
 try{await img.decode()}catch(_){await new Promise(r=>{if(img.complete)r();img.onload=r;img.onerror=r})}
 await quiet();const c=document.createElement('canvas');c.width=TW;c.height=TH;const x=c.getContext('2d');x.drawImage(img,0,0,TW,TH);
 {await wait(SAFARI?60:30);await quiet();x.clearRect(0,0,TW,TH);x.drawImage(img,0,0,TW,TH)} // Safari can paint fonts/photos of a fresh SVG image one frame late
 return c}

/* ---------- WebGL: the leaf is a mesh bent around a cylinder (engine from the test) ---------- */
let gl=null;
if(!RM){try{gl=cv.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'high-performance'})}catch(_){gl=null}}
let GL=!!gl;
const VS=`attribute vec2 a;uniform vec2 uO,uV;uniform float uS,uW,uH,uX0,uCurl,uR,uZ,uF,uSpine;uniform vec2 uP,uN;
varying vec2 vUv;varying float vSh,vGl,vD,vX;
void main(){vec2 p=vec2(uX0+a.x*uW,a.y*uH);vUv=a;vec3 q=vec3(p,0.);vSh=1.;vGl=0.;
 float d=dot(p-uP,uN);vD=d;
 if(uCurl>.5&&d>0.){vec2 b=p-uN*d;float PI=3.14159265;
  if(d<PI*uR){float t=d/uR;q=vec3(b+uN*(uR*sin(t)),uR*(1.-cos(t)));float k=uSpine>.5?uF:1.;vSh=1.-.32*k*sin(t);vGl=.22*k*pow(max(0.,sin(t-.45)),10.);}
  else{q=vec3(b-uN*(d-PI*uR),2.*uR);vSh=uSpine>.5?1.-.04*uF:.96;}}
 vX=q.x;vec2 s=uO+q.xy*uS;gl_Position=vec4(s.x/uV.x*2.-1.,1.-s.y/uV.y*2.,-q.z/(uW*6.)+uZ,1.);}`;
const FS=`precision highp float;uniform sampler2D uT;uniform float uBack,uCurl,uShad,uR,uW,uSpine,uF;uniform vec2 uP,uN;uniform float uX0,uH,uClip;
varying vec2 vUv;varying float vSh,vGl,vD,vX;
void main(){if(uClip>.5&&vX<-.5)discard;vec4 c;
 if(!gl_FrontFacing&&uBack<.5){vec4 f=texture2D(uT,vec2(1.-vUv.x,vUv.y));float l=dot(f.rgb,vec3(.3,.59,.11));c=vec4(mix(vec3(.93,.9,.87),vec3(.78,.75,.72),(1.-l)*.12),1.);}
 else c=texture2D(uT,gl_FrontFacing?vUv:vec2(1.-vUv.x,vUv.y));
 float sh=vSh;
 if(uShad>.5){vec2 p=vec2(uX0+vUv.x*uW,vUv.y*uH);float d=dot(p-uP,uN);if(d>uR*.6)sh*=1.-.45*uF*exp(-(d-uR*.6)/(uW*.12));}
 if(uSpine>.5){float x=abs(uX0+vUv.x*uW);sh*=mix(.72,1.,smoothstep(0.,uW*.09,x));}
 gl_FragColor=vec4(c.rgb*sh+vGl,1.);}`;
let prog,cntIdx,tex=[],L={},FACE_BACK,FACE_FRONT;
function shd(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o}
function initGL(){
 prog=gl.createProgram();gl.attachShader(prog,shd(gl.VERTEX_SHADER,VS));gl.attachShader(prog,shd(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
 ['uO','uV','uS','uW','uH','uX0','uCurl','uR','uZ','uP','uN','uT','uBack','uShad','uSpine','uClip','uF'].forEach(n=>L[n]=gl.getUniformLocation(prog,n));
 const NX=48,NY=24,v=[],ix=[];for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++)v.push(i/NX,j/NY);
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+1,c=a+NX+1,d=c+1;ix.push(a,c,b,b,c,d)}
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);
 const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);cntIdx=ix.length;
 const al=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
 FACE_BACK=gl.BACK;FACE_FRONT=gl.FRONT;gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
 gl.viewport(0,0,cv.width,cv.height);
}
function upload(i,c){const t=tex[i]||gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c); // throws on a tainted canvas -> fallback
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);tex[i]=t;
 setCurl(null);quad(t,0,{}); /* prewarm: the first use of a texture on iOS can stall */}

/* ---------- state ---------- */
let s=0,A=null,ready=false,introOn=false;
const RP=()=>PW*.06, endX=()=>D?-PW:Math.PI*RP()-PW; // phone: a turned page stays bent at the spine
function quad(t,x0,o={}){
 gl.uniform1f(L.uX0,x0);gl.uniform1f(L.uCurl,o.curl?1:0);gl.uniform1f(L.uZ,o.z||0);gl.uniform1f(L.uShad,o.shad?1:0);
 gl.uniform1f(L.uBack,o.backTex?1:0);gl.uniform1f(L.uClip,!D&&o.curl?1:0);gl.uniform1f(L.uSpine,D?1:0);gl.bindTexture(gl.TEXTURE_2D,t);gl.drawElements(gl.TRIANGLES,cntIdx,gl.UNSIGNED_SHORT,0)}
function curlOf(G0,F){let nx=G0[0]-F[0],ny=G0[1]-F[1];const len=Math.hypot(nx,ny);
 if(len<.5)return {P:[PW*3,0],N:[1,0],R:PW*.1};
 nx/=len;ny/=len;if(nx<.15){nx=.15;ny=Math.sign(ny||1)*Math.sqrt(1-.0225)}
 const toEnd=Math.hypot(F[0]-endX(),F[1]-G0[1]),toStart=len;let R=PW*.12
  *Math.min(1,Math.max(.12,toStart/(PW*.55)))   // near the start: no sharp crease
  *Math.min(1,toEnd/(PW*.35));                  // towards the end: smoothly to zero
 R=Math.max(R,D?.01:.5);                        // shader divides by R; on the computer the last frame must lie flat (πR/2 of shift)
 if(!D)R=Math.max(R,Math.min(RP(),toStart*.3)); // phone: the bend at the spine stays
 let P=[(G0[0]+F[0])/2-nx*Math.PI*R/2,(G0[1]+F[1])/2-ny*Math.PI*R/2];
 const m=Math.max(-P[0]*nx+(0-P[1])*ny,-P[0]*nx+(PH-P[1])*ny);if(m>0){P[0]+=nx*m;P[1]+=ny*m}
 const q=Math.min(1,Math.min(toEnd,toStart)/(PW*.35)),f=q*q*(3-2*q);
 return {P,N:[nx,ny],R,f}}
function setCurl(c){if(c){gl.uniform2f(L.uP,c.P[0],c.P[1]);gl.uniform2f(L.uN,c.N[0],c.N[1]);gl.uniform1f(L.uR,c.R);gl.uniform1f(L.uF,c.f??1)}else{gl.uniform1f(L.uF,0);gl.uniform2f(L.uP,PW*9,0);gl.uniform2f(L.uN,1,0);gl.uniform1f(L.uR,1)}}
const parked=()=>curlOf([PW,PH*.6],[endX(),PH*.6]);
const T=i=>i>=0&&i<N?tex[i]:null;
function draw(){if(!GL)return;
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniform2f(L.uO,OX*DPR,OY*DPR);gl.uniform2f(L.uV,cv.width,cv.height);gl.uniform1f(L.uS,DPR);gl.uniform1f(L.uW,PW);gl.uniform1f(L.uH,PH);
 if(D){
  if(!A){setCurl(null);if(T(back(s-1)))quad(T(back(s-1)),-PW,{});if(T(front(s)))quad(T(front(s)),0,{});return}
  setCurl(curlOf(A.G0,A.F));
  if(T(A.L))quad(T(A.L),-PW,{z:.001});
  if(T(A.R))quad(T(A.R),0,{z:.001,shad:1});
  gl.enable(gl.CULL_FACE);gl.cullFace(FACE_BACK);quad(T(A.lf),0,{curl:1});
  gl.cullFace(FACE_FRONT);quad(T(A.lb)||T(A.lf),0,{curl:1,backTex:!!T(A.lb)});gl.disable(gl.CULL_FACE);
 }else{
  if(!A){setCurl(null);quad(T(s),0,{z:.002});if(s>0){setCurl(parked());quad(T(s-1),0,{curl:1,z:.001})}return}
  if(T(A.under)){setCurl(curlOf(A.G0,A.F));quad(T(A.under),0,{z:.002,shad:1})}
  if(A.pk>=0){setCurl(parked());quad(T(A.pk),0,{curl:1,z:.001})}
  setCurl(curlOf(A.G0,A.F));quad(T(A.lf),0,{curl:1});
 }
}

/* ---------- live HTML page on top of the texture while nothing moves ---------- */
let shownW=[];
// every page is laid out once at load (fixed place, own layer); showing a page = toggling a class (visibility)
function placePages(){pgw.forEach((w,i)=>{w.style.left=(D&&i%2===0?PW:0)+'px';w.style.clipPath=(!D&&GL&&i>0)?`inset(0 0 0 ${PARK_C}px)`:''})}
function showLive(fade){const want=D?[[back(s-1),0],[front(s),PW]]:[[s,0]];const now=[];
 want.forEach(([i])=>{if(i<0||i>=N)return;const w=pgw[i];
  if(fade&&!shownW.includes(w)){w.classList.remove('fade');void w.offsetWidth;w.classList.add('fade')}now.push(w)});
 pgw.forEach(w=>w.classList.toggle('on',now.includes(w)));shownW=now;
 if(D){spn[0].classList.toggle('off',back(s-1)<0);spn[1].classList.toggle('off',front(s)>=N)}
 live.classList.remove('turning');placeShadow()}
function hideLive(){if(document.activeElement&&live.contains(document.activeElement))document.activeElement.blur();live.classList.add('turning')}
let PARK_C=0;
// shadow box = the pages that lie on the table; set once per state, during a turn only transform changes
let SH=[0,1];
function placeShadow(){const x0=D?(back(s-1)>=0?OX-PW:OX):OX,x1=D?(front(s)<N?OX+PW:OX):OX+PW;SH=[x0,x1-x0];
 shadowEl.style.transform='';shadowEl.style.left=x0+'px';shadowEl.style.top=OY+'px';shadowEl.style.width=(x1-x0)+'px';shadowEl.style.height=PH+'px';placeStack()}
// page block thickness: edges of the sheets peek out under the pages (left grows as you read, right melts)
const stk=$('#stk'),stL=stk.querySelector('.sl'),stR=stk.querySelector('.sr'),STK=D?10:6;
function edges(n,sx,cover){const o=[];for(let k=1;k<=n;k++){const c=cover&&k===1?'#3a3532':k===n?'#a99f95':(k%2?'#d6cdc3':'#f6f1ec');o.push(`${(sx*k*.6).toFixed(1)}px ${k}px 0 ${c}`)}return o.join(',')||'none'}
function placeStack(){const nL=D?Math.round(STK*s/maxS):0,nR=Math.round(STK*(maxS-s)/maxS);
 const box=(e,x,n,sx,cv)=>{e.style.left=x+'px';e.style.top=OY+'px';e.style.width=PW+'px';e.style.height=PH+'px';e.style.boxShadow=edges(n,sx,cv);e.style.visibility=n?'visible':'hidden'};
 box(stL,OX-PW,nL,-1,false);box(stR,OX,nR,1,s===0)}
// desktop: when a side has no page under the leaf (cover, back cover), its shadow follows the leaf instead of staying on the table
function trackShadow(){if(!D||!A||(A.L>=0&&A.R>=0))return;if(A.L<0)stL.style.visibility='hidden';if(A.R<0)stR.style.visibility='hidden';
 const fold=Math.max(0,Math.min(PW,(PW+A.F[0])/2)),tip=Math.max(0,Math.min(PW,-A.F[0]));
 const x0=A.L>=0?OX-PW:OX-tip,x1=A.R>=0?OX+PW:OX+fold;
 shadowEl.style.transformOrigin='0 0';shadowEl.style.transform=`translateX(${x0-SH[0]}px) scaleX(${Math.max(.001,(x1-x0)/SH[1])})`}

/* ---------- textures: dirty pages get redrawn quietly ---------- */
const dirtySet=new Set();let dirtyT=0;
// heavy work (page -> texture) runs only when idle, one page per slot, never while a leaf moves
const idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:1500}):setTimeout(f,60);
const quiet=()=>new Promise(r=>{const go=()=>idle(()=>{if(A||pt)setTimeout(go,250);else r()});go()});
function dirty(i){if(!GL||i<0)return;dirtySet.add(i);clearTimeout(dirtyT);dirtyT=setTimeout(flushDirty,140)}
let flushing=false;
async function flushDirty(){if(flushing)return;flushing=true;
 while(dirtySet.size){await quiet();const i=dirtySet.values().next().value;dirtySet.delete(i);let c;try{c=await rasterize(i)}catch(e){toFallback(e);break}
  await quiet();if(!GL)break;upload(i,c);if(!A)draw()}
 flushing=false}
function toFallback(e){if(!GL)return;GL=false;console.warn('KUKU: WebGL pages off',e);document.body.classList.add('nogl');A=null;placePages();showLive(false)}

/* ---------- turning (engine from the test, plus jumps over several pages) ---------- */
const easeInOutSoft=t=>t<.35?(t/.35)*(t/.35)*.25:.25+.75*(1-Math.pow(1-(t-.35)/.65,2.2)),easeOut=t=>1-Math.pow(1-t,3),easeIO=t=>(1-Math.cos(Math.PI*t))/2,easeOutQ=t=>1-(1-t)*(1-t);
let rafId=0,queued=0;
let lastNow=0;
function loop(now){rafId=0;const dt=lastNow?Math.min(64,Math.max(1,now-lastNow)):16.7;lastNow=now;
 if(A&&A.phase==='drag'&&A.T){const a=1-Math.pow(1-.42,dt/16.7);A.F=[A.F[0]+(A.T[0]-A.F[0])*a,A.F[1]+(A.T[1]-A.F[1])*a]}
 if(A&&A.phase==='anim'){if(A.t0==null)A.t0=now;const k=Math.min(1,Math.max(0,(now-A.t0)/A.dur)),e=(A.auto?(D?easeIO:easeInOutSoft):(D?easeOutQ:easeOut))(k);A.F=[A.from[0]+(A.to[0]-A.from[0])*e,A.from[1]+(A.to[1]-A.from[1])*e-(A.auto?Math.pow(Math.sin(Math.PI*e),2)*PH*(D?.035:.07):0)];if(k>=1){finish();return}}
 trackShadow();draw();if(A)rafId=requestAnimationFrame(loop);else lastNow=0}
const kick=()=>{if(!rafId)rafId=requestAnimationFrame(loop)};
function start(dir,gy,t){
 if(t===undefined)t=s+dir;t=Math.max(0,Math.min(maxS,t));if(t===s||Math.sign(t-s)!==dir)return false;
 const y=Math.min(PH*.97,Math.max(PH*.03,gy));
 A={dir,t,G0:[PW,y],F:dir>0?[PW,y]:[endX(),y],phase:'drag'};
 if(D){if(dir>0){A.L=back(s-1);A.R=t<=maxS?front(t):-1;A.lf=front(s);A.lb=back(t-1)}else{A.L=back(t-1);A.R=front(s);A.lf=front(t);A.lb=back(s-1)}}
 else{if(dir>0){A.under=t;A.pk=s-1;A.lf=s}else{A.under=s;A.pk=t-1;A.lf=t}}
 hideLive();rustle();return true}
function release(done,ms,auto){if(!A)return;A.phase='anim';A.auto=!!auto;A.from=A.F.slice();A.t0=null;
 const end=A.dir>0?(done?[endX(),A.G0[1]]:A.G0.slice()):(done?A.G0.slice():[endX(),A.G0[1]]);A.to=end;A.done=done;
 const dist=Math.hypot(end[0]-A.F[0],end[1]-A.F[1]);A.dur=ms??(D?Math.max(380,Math.min(820,dist/PW*560)):Math.max(300,Math.min(700,dist/PW*420)));kick()}
function finish(){const a=A;A=null;if(a.done)s=a.t;draw();showLive(false);if(a.done){pushHash();seenHint()}
 if(queued){const q=queued;queued=0;go(q)}}
// go to a state with an automatic turn; several pages are skipped in one turn
function goState(t){t=Math.max(0,Math.min(maxS,t));if(t===s)return;
 if(!GL){s=t;showLive(true);pushHash();seenHint();return}
 if(A){queued=t;return}
 const dir=t>s?1:-1;if(!start(dir,PH*.62,t))return;seenHint();A.F=dir>0?[PW*.98,PH*.62]:[endX()+PW*.02,PH*.62];A.phase='wait';draw();
 requestAnimationFrame(()=>{if(A&&A.phase==='wait')release(true,D?950:700,true)})}
const go=t=>goState(t);
const goPage=n=>goState(sOf(Math.max(1,Math.min(N,n))));
const turn=dir=>{if(A&&A.lift){A=null;draw();showLive(false)}if(A&&(A.phase==='anim'||A.phase==='wait')){queued=(queued||A.t)+dir;return}if(A)return;goState(s+dir)};

/* ---------- input: drag or swipe from anywhere on the page, tap left/right part ---------- */
let pt=null;
const toPage=e=>[e.clientX-OX,e.clientY-OY];
live.addEventListener('pointerdown',e=>{if(!ready||introOn||e.button>0)return;if(e.target.closest('input,label,textarea,select'))return;
 const p=toPage(e);pt={id:e.pointerId,x0:p[0],y0:p[1],hist:[[p[0],performance.now()]],moved:false,tgt:e.target}});
live.addEventListener('pointermove',e=>{if(!pt||e.pointerId!==pt.id)return;const p=toPage(e),dx=p[0]-pt.x0;pt.hist.push([p[0],performance.now()]);if(pt.hist.length>6)pt.hist.shift();
 if(!pt.moved){if(Math.abs(dx)<6)return;if(A&&A.lift){A=null;draw()}if(A&&(A.phase==='anim'||A.phase==='wait')){pt=null;return}pt.moved=true;live.dataset.dragged='1';
  try{live.setPointerCapture(e.pointerId)}catch(_){}live.classList.add('drag');
  if(!GL){return}
  if(!start(dx<0?1:-1,pt.y0)){pt.dead=true;return}seenHint()}
 if(!GL||pt.dead||!A)return;const k=D?1.15:1.9,dy=(p[1]-pt.y0)*.35;
 A.T=A.dir>0?[PW+dx*k,A.G0[1]+dy]:[endX()+dx*k,A.G0[1]+dy];
 A.T[0]=Math.max(endX(),Math.min(PW,A.T[0]));kick()});
const up=e=>{if(!pt||(e&&e.pointerId!==undefined&&e.pointerId!==pt.id))return;live.classList.remove('drag');setTimeout(()=>{delete live.dataset.dragged},0);const p=pt;pt=null;
 if(!p.moved){if(p.tgt.closest('button,a,.days'))return; // the click does its own job
  const x=p.x0;if(D?(x>PW*.25):(x>PW*.55))turn(1);else if(D?(x<-PW*.25):(x<PW*.35))turn(-1);return}
 const h=p.hist,v=h.length>1?(h[h.length-1][0]-h[0][0])/Math.max(1,h[h.length-1][1]-h[0][1]):0;
 if(!GL){const dx=h[h.length-1][0]-p.x0;if(Math.abs(dx)>40||Math.abs(v)>.3)turn(dx<0?1:-1);return}
 if(!A||p.dead)return;
 const span=PW-endX(),prog=A.dir>0?(PW-A.F[0])/span:(A.F[0]-endX())/span;
 release(prog>.33||(A.dir>0?v<-.35:v>.35))};
live.addEventListener('pointerup',up);live.addEventListener('pointercancel',up);addEventListener('blur',()=>up());
live.addEventListener('lostpointercapture',e=>{if(e.target===live&&pt&&e.pointerId===pt.id)up(e)});
// a click that ends a drag must not press a button under the finger
live.addEventListener('click',e=>{if(live.dataset.dragged){e.preventDefault();e.stopPropagation()}},true);
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g&&ready){e.preventDefault();goPage(+g.dataset.go)}});
addEventListener('keydown',e=>{if(!ready||e.target.closest('input'))return;if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();turn(1)}if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();turn(-1)}});
if(D){let wl=0;addEventListener('wheel',e=>{const n=performance.now();if(!ready||n-wl<900||Math.abs(e.deltaY)+Math.abs(e.deltaX)<8)return;wl=n;turn((e.deltaY||e.deltaX)>0?1:-1)},{passive:true})}
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(Math.abs(innerWidth-VW)>40&&!(document.activeElement&&document.activeElement.tagName==='INPUT')){location.replace(location.pathname+location.search+'#page-'+nOf(s));location.reload()}},300)});

/* ---------- hash #page-N ---------- */
let ownHash='';
function pushHash(){const h='#page-'+nOf(s);if(location.hash!==h){try{history.replaceState(null,'',h)}catch(_){ownHash=h;location.hash=h}}}
addEventListener('hashchange',()=>{if(location.hash===ownHash){ownHash='';return}const m=/^#page-(\d)$/.exec(location.hash);goPage(m?+m[1]:1)});
const m0=/^#page-(\d)$/.exec(location.hash);const startS=m0?sOf(+m0[1]):0;

/* ---------- sound (off by default, desktop bookmark) ---------- */
let ac=null,soundOn=false;
snd.addEventListener('click',()=>{soundOn=!soundOn;snd.setAttribute('aria-pressed',soundOn);if(soundOn&&!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(_){}makeNoise()}if(ac&&ac.state==='suspended')ac.resume()});
let noise=null;const RD=.42;
function makeNoise(){if(!ac||noise)return;const n=Math.floor(ac.sampleRate*RD);noise=ac.createBuffer(1,n,ac.sampleRate);const x=noise.getChannelData(0);
 for(let i=0;i<n;i++){const t=i/n;x[i]=(Math.random()*2-1)*Math.pow(Math.sin(Math.PI*t),1.6)*(.6+.4*Math.random())}}
function rustle(){if(!soundOn||!ac||introOn||!noise)return;const d=RD,b=noise;
 const so=ac.createBufferSource();so.buffer=b;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.setValueAtTime(900,ac.currentTime);f.frequency.linearRampToValueAtTime(3200,ac.currentTime+d);f.Q.value=.8;const g=ac.createGain();g.gain.value=.22;so.connect(f).connect(g).connect(ac.destination);so.start()}

/* ---------- hint: once per visit ---------- */
let hintSeen=false;try{hintSeen=sessionStorage.getItem('kuku-hint')==='1'}catch(_){}
function showHint(){if(hintSeen||s!==0)return;hint.style.left=(OX+PW-hint.offsetWidth-(D?24:12))+'px';hint.style.top=(OY+PH-hint.offsetHeight-(D?40:54))+'px';hint.classList.add('on');setTimeout(()=>hint.classList.remove('on'),6000)}
function seenHint(){hint.classList.remove('on');if(hintSeen)return;hintSeen=true;try{sessionStorage.setItem('kuku-hint','1')}catch(_){}}

/* ---------- corner lift with the same engine ---------- */
function liftCorner(done){if(!GL||s!==0||RM){done&&done();return}
 if(!start(1,PH*.97)){done&&done();return}
 A.lift=true;A.G0=[PW,PH*.985];A.F=A.G0.slice();A.T=[PW*.83,PH*.86];kick();const mine=A;
 setTimeout(()=>{if(A===mine&&A.phase==='drag'){release(false,480);setTimeout(()=>done&&done(),500)}else done&&done()},380)}

/* ---------- entry: empty table, the journal lands, shadow tightens, micro bounce, corner lifts ---------- */
let introSeen=false;try{introSeen=sessionStorage.getItem('kuku-intro')==='1'}catch(_){}
const s1=shadowEl.querySelector('.s1'),s2=shadowEl.querySelector('.s2');
function finalState(){table.style.transform=D?'':'rotate(2.2deg)';stage.style.transform='';stage.style.willChange='';stage.classList.add('on');s1.style.opacity=0;s2.style.opacity=1;document.body.classList.add('ready')}
function intro(){
 if(RM||introSeen||startS>0){stage.style.transition='opacity .5s';finalState();setTimeout(()=>{stage.style.transition='';ready=true;showHint()},500);return}
 try{sessionStorage.setItem('kuku-intro','1')}catch(_){}
 introOn=true;stage.style.willChange='transform,opacity';
 const tr=D?'':'rotate(2.2deg) ',E='cubic-bezier(.22,1,.36,1)',B='cubic-bezier(.33,.7,.4,1)',dur=1000,del=150;
 const anims=[
  $('#props').animate([{transform:'scale(1.07)'},{transform:'scale(1)'}],{duration:1500,easing:E}),
  table.animate([{transform:tr+'scale(1.07)'},{transform:tr+'scale(1)'}],{duration:1500,easing:E,fill:'forwards'}),
  stage.animate([
   {offset:0,transform:'translateY(-62vh) rotate(-9deg) scale(1.16)',opacity:1},
   {offset:.62,transform:'translateY(0) rotate(-1.2deg) scale(1)',opacity:1,easing:'cubic-bezier(.3,0,.4,1)'},
   {offset:.76,transform:'translateY(-4px) rotate(.35deg) scale(1.003)',opacity:1},
   {offset:.9,transform:'translateY(0) rotate(-.12deg) scale(.999)',opacity:1},
   {offset:1,transform:'none',opacity:1}],{duration:dur,delay:del,easing:B,fill:'both'}),
  s1.animate([{opacity:1,transform:'translate(30px,50px)'},{opacity:0,offset:.62,transform:'none'},{opacity:0,transform:'none'}],{duration:dur,delay:del,easing:B,fill:'both'}),
  s2.animate([{opacity:0},{opacity:0,offset:.4},{opacity:1,offset:.62},{opacity:1}],{duration:dur,delay:del,fill:'both'})];
 let ended=false;const end=skip=>{if(ended)return;ended=true;removeEventListener('pointerdown',skipFn,true);
  finalState();anims.forEach(a=>a.cancel());introOn=false;ready=true;
  if(skip)showHint();else liftCorner(showHint)};
 const skipFn=()=>end(true);addEventListener('pointerdown',skipFn,true);
 anims[2].finished.then(()=>end(false)).catch(()=>{});
}

/* ---------- boot: fonts + photos -> snapshots of all pages -> textures -> entry ---------- */
async function boot(){
 const fontsReady=Promise.all([`400 16px "${FAM[FV]}"`,`700 16px "${FAM[FV]}"`,'400 16px "Yeseva One"','300 16px Piazzolla','italic 300 16px Piazzolla','600 16px Piazzolla','400 16px Oswald','500 16px Oswald','600 16px Caveat'].map(f=>document.fonts.load(f,'Аа'))).then(()=>document.fonts.ready);
 const tableReady=(()=>{const i=new Image();i.src=D?'img/table.webp':'img/table-p.webp';return i.decode().catch(()=>{})})();
 const imgsReady=Promise.all(imgs.map(i=>i.decode().catch(()=>{})));
 await Promise.race([Promise.all([fontsReady,imgsReady]),wait(4000)]);
 placePages();fitMast();
 s=startS;
 if(GL){try{
  initGL();
  await buildFontCSS();
  await Promise.all([...new Set(imgs.map(i=>i.dataset.im))].map(n=>toData(`im/${n}-${IMV}.webp`).then(d=>{DATA[n]=d})));
  PARK_C=Math.ceil(parked().P[0]+parked().R)+1;placePages();
  // pages that are on screen first, then the rest
  const order=[...new Set([...(D?[back(s-1),front(s),front(s+1),back(s)]:[s,s+1,s-1]),...pgw.map((_,i)=>i)])].filter(i=>i>=0&&i<N);
  const first=order.slice(0,D?4:3);
  for(const i of first)upload(i,await rasterize(i));
  draw();showLive(false);
  await Promise.race([tableReady,wait(800)]);await raf2();
  intro();
  // the rest of the pages: idle time only; then one quiet second pass (fonts in a fresh SVG image can paint late)
  for(const i of order.slice(first.length)){await quiet();const c=await rasterize(i);await quiet();upload(i,c);if(!A)draw()}
  setTimeout(()=>pgw.forEach((_,i)=>dirty(i)),1500);
 }catch(e){toFallback(e);await raf2();intro()}}
 else{document.body.classList.add('nogl');showLive(false);await Promise.race([tableReady,wait(800)]);await raf2();intro()}
}
window.__kuku={svgOf:i=>svgOf(i),get s(){return s},get A(){return A},get GL(){return GL},get ready(){return ready},PW,PH,OX,OY,D,goPage,turn,draw,
 set:(dir,fx,fy)=>{if(!A)start(dir,PH*.6);A.phase="drag";A.T=null;A.F=[fx*PW,fy*PH];trackShadow();draw()},release:d=>release(d)};
boot();
}
