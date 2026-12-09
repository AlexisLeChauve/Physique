/* Logique du site : navigation, parcours, exercices, QCM, labo. */
/* Affiche les formules LaTeX \( ... \) et \[ ... \] avec KaTeX. */
function renderMath(el){
  if(window.renderMathInElement) renderMathInElement(el,{delimiters:[{left:"\\[",right:"\\]",display:true},{left:"\\(",right:"\\)",display:false}],throwOnError:false});
}
renderMath(document.body);

(function(){
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt=(x,d=2)=>(Math.abs(x)<1e-12?0:x).toLocaleString('fr-FR',{maximumFractionDigits:d,minimumFractionDigits:0});
  const v=id=>+document.getElementById(id).value;
  const PI2=2*Math.PI, DEG=Math.PI/180;

  /* routage */
  const views=$$('.view').map(x=>x.dataset.view);
  let labActive=false;
  function show(){
    let h=location.hash.slice(1); if(!views.includes(h)) h='accueil';
    $$('.view').forEach(x=>x.hidden=x.dataset.view!==h);
    $$('.tabs a').forEach(a=>a.setAttribute('aria-current',a.getAttribute('href')==='#'+h?'page':'false'));
    const cur=$('.tabs a[aria-current="page"]'); if(cur) cur.scrollIntoView({block:'nearest',inline:'nearest'});
    window.scrollTo(0,0);
    labActive=h==='labo';
  }
  window.addEventListener('hashchange',show);
  document.addEventListener('click',e=>{
    const j=e.target.closest('[data-jump]'); if(j){e.preventDefault();const el=document.getElementById(j.dataset.jump);const vw=el.closest('.view');if(vw&&vw.hidden){location.hash=vw.dataset.view;setTimeout(()=>el.scrollIntoView(),60)}else el.scrollIntoView({behavior:'smooth'});return}
    const lb=e.target.closest('[data-lab]'); if(lb) setTimeout(()=>setMode(lb.dataset.lab),0);
    const f=e.target.closest('[data-filter]'); if(f) setTimeout(()=>filterEx(+f.dataset.filter),0);
    const q=e.target.closest('[data-qcm]'); if(q) setTimeout(()=>{qch=+q.dataset.qcm;renderQ()},0);
  });

  /* parcours */
  const plan=store.get('meca-plan',{}), boxes=$$('#plan input');
  function meter(){const n=boxes.filter(b=>b.checked).length;$('#planMeter').style.width=(100*n/boxes.length)+'%'}
  boxes.forEach(b=>{b.checked=!!plan[b.id];b.addEventListener('change',()=>{plan[b.id]=b.checked;store.set('meca-plan',plan);meter()})});meter();

  /* exercices */
  function filterEx(n){$$('.chip[data-f]').forEach(c=>c.setAttribute('aria-pressed',+c.dataset.f===n));$$('.ex').forEach(x=>x.hidden=n&&+x.dataset.ch!==n)}
  $$('.chip[data-f]').forEach(c=>c.addEventListener('click',()=>filterEx(+c.dataset.f)));

  /* table énoncé → méthode */
  const decRows=$$('#decT tbody tr');
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  $('#decQ').addEventListener('input',e=>{
    const q=norm(e.target.value.trim());let grp=null,grpHit=false,n=0;
    const groups=[];
    decRows.forEach(r=>{if(r.classList.contains('grp')){grp={r,hit:false};groups.push(grp);return}
      const hit=!q||norm(r.textContent).includes(q);r.hidden=!hit;if(hit){n++;if(grp)grp.hit=true}});
    groups.forEach(g=>g.r.hidden=!g.hit);
    $('#decN').textContent=q?(n?n+' ligne'+(n>1?'s':'')+' trouvée'+(n>1?'s':'')+'.':'Aucune ligne : essaie un mot plus court (ex. « vitesse », « sol », « ressort »).'):'';
  });

  /* QCM */
  let qch=0, order=QCM.map((_,i)=>i), answers={};
  function renderQ(){
    $$('.qf').forEach(c=>c.setAttribute('aria-pressed',+c.dataset.q===qch));
    const list=order.filter(i=>!qch||QCM[i].ch===qch);
    $('#qlist').innerHTML=list.map(i=>{const q=QCM[i];const done=answers[i]!==undefined;
      return '<div class="q" data-i="'+i+'"><div class="q-h"><span>'+q.q+'</span></div><div class="opts">'+
      q.c.map((c,j)=>{let cl='opt';if(done){if(j===q.a)cl+=' ok';else if(j===answers[i])cl+=' ko'}return '<button class="'+cl+'" data-j="'+j+'"'+(done?' disabled':'')+'>'+c+'</button>'}).join('')+
      '</div>'+(done?'<div class="fb">'+(answers[i]===q.a?'<b class="g">Correct.</b> ':'<b class="r">Faux.</b> ')+q.e+'</div>':'')+'</div>'}).join('');
    const got=list.filter(i=>answers[i]!==undefined), ok=got.filter(i=>answers[i]===QCM[i].a).length;
    renderMath($('#qlist'));
    $('#score').innerHTML='Score <b>'+ok+'</b> / '+got.length+' répondues · '+list.length+' questions';
  }
  $('#qlist').addEventListener('click',e=>{const b=e.target.closest('.opt');if(!b||b.disabled)return;const i=+b.closest('.q').dataset.i;answers[i]=+b.dataset.j;const y=window.scrollY;renderQ();window.scrollTo(0,y)});
  $$('.qf').forEach(c=>c.addEventListener('click',()=>{qch=+c.dataset.q;renderQ()}));
  $('#qReset').addEventListener('click',()=>{answers={};renderQ()});
  $('#qShuffle').addEventListener('click',()=>{for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}answers={};renderQ()});
  renderQ();

  /* outils de dessin */
  const C1='#f0b23a', C2='#3fc5d2', CR='#ff7a6e', CW='#e3eaee', CG='#5fd08a';
  function screen(ctx,W,H,nx,ny){
    ctx.fillStyle='#0b1215';ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='rgba(140,190,200,.13)';ctx.lineWidth=1;
    for(let i=0;i<=nx;i++){const x=Math.round(i*W/nx)+.5;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
    for(let j=0;j<=ny;j++){const y=Math.round(j*H/ny)+.5;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
  }
  function arrow(ctx,x1,y1,x2,y2,col,w,dash){
    const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy);if(L<2)return;
    ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w||2.4;if(dash)ctx.setLineDash(dash);
    const ux=dx/L,uy=dy/L,hl=Math.min(11,L*.45);
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2-ux*hl*.8,y2-uy*hl*.8);ctx.stroke();ctx.setLineDash([]);
    ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-ux*hl-uy*hl*.45,y2-uy*hl+ux*hl*.45);ctx.lineTo(x2-ux*hl+uy*hl*.45,y2-uy*hl-ux*hl*.45);ctx.closePath();ctx.fill();ctx.restore();
  }
  function label(ctx,t,x,y,col,size){const fs=size||14;ctx.fillStyle=col||'rgba(220,235,240,.85)';ctx.font=fs+'px ui-monospace,SFMono-Regular,Menlo,monospace';
    const marks=[];let clean='';for(const ch of t){if(ch==='\u20d7')marks.push(clean.length);else clean+=ch}
    ctx.fillText(clean,x,y);
    marks.forEach(i=>{const x1=x+ctx.measureText(clean.slice(0,i-1)).width,x2=x+ctx.measureText(clean.slice(0,i)).width,yy=y-fs*0.86;ctx.save();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x1+.5,yy);ctx.lineTo(x2,yy);ctx.moveTo(x2-3,yy-2.4);ctx.lineTo(x2,yy);ctx.lineTo(x2-3,yy+2.4);ctx.stroke();ctx.restore()})}
  function dot(ctx,x,y,r,col){ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}
  function glowLine(ctx,pts,col,w,dash){ctx.save();ctx.strokeStyle=col;ctx.lineWidth=w||2.4;ctx.shadowColor=col;ctx.shadowBlur=dash?0:8;if(dash)ctx.setLineDash(dash);ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();ctx.restore()}

  /* héros : chronophotographie d'un tir */
  const hc=$('#heroScope'),hx=hc.getContext('2d');let ht=0;
  function hero(){const W=hc.width,H=hc.height;screen(hx,W,H,10,6);
    const g=9.81,v0=14,al=55*DEG,tf=2*v0*Math.sin(al)/g,d=v0*v0*Math.sin(2*al)/g,sc=(W-80)/d,ox=40,oy=H-30;
    const P=t=>[ox+v0*Math.cos(al)*t*sc, oy-(v0*Math.sin(al)*t-g*t*t/2)*sc];
    const pts=[];for(let t=0;t<=tf+1e-9;t+=tf/120)pts.push(P(t));
    glowLine(hx,pts,'rgba(240,178,58,.35)',1.5,[5,5]);
    hx.strokeStyle='rgba(140,190,200,.4)';hx.beginPath();hx.moveTo(0,oy+.5);hx.lineTo(W,oy+.5);hx.stroke();
    for(let k=0;k<=12;k++){const t=k*tf/12,[x,y]=P(t);dot(hx,x,y,3,'rgba(220,235,240,.45)')}
    const t=(ht%(tf+0.8)), tt=Math.min(t,tf),[x,y]=P(tt);
    const vx=v0*Math.cos(al),vy=v0*Math.sin(al)-g*tt,ks=5.5;
    arrow(hx,x,y,x+vx*ks,y,'rgba(240,178,58,.55)',1.6,[4,4]);arrow(hx,x,y,x,y-vy*ks,'rgba(240,178,58,.55)',1.6,[4,4]);
    arrow(hx,x,y,x+vx*ks,y-vy*ks,C1,2.6);arrow(hx,x,y,x,y+g*ks,CR,2.4);
    dot(hx,x,y,7,C2);
    label(hx,'v⃗',x+vx*ks+6,y-vy*ks-4,C1);label(hx,'a⃗ = g⃗',x+8,y+g*ks+4,CR);
    label(hx,'tir à 55° · un point toutes les '+fmt(tf/12,2)+' s',12,22);
    if(!reduce){ht+=1/60;requestAnimationFrame(hero)}}
  hero();

  /* ============ LABO ============ */
  const lc=$('#labScope'),lx=lc.getContext('2d'),LW=lc.width,LH=lc.height;
  let mode='tir', T=0, last=0;
  const outs={tV:x=>fmt(x,1)+' m/s',tA:x=>x+'°',tH:x=>fmt(x,1)+' m',cR:x=>fmt(x,1)+' m',cW:x=>fmt(x,1)+' rad/s',cB:x=>fmt(x,2)+' rad/s²',rK:x=>x+' N/m',rM:x=>fmt(x,1)+' kg',rX:x=>fmt(x*100,0)+' cm',rV:x=>fmt(x,2)+' m/s',pL:x=>fmt(x,2)+' m',pT:x=>x+'°',iT:x=>x+'°',iS:x=>fmt(x,2),iD:x=>fmt(x,2),dB:x=>fmt(x,1)+' m',dV:x=>fmt(x,1)+' m/s',vK:x=>x+' N/m',vM:x=>fmt(x,2)+' kg',vD:x=>fmt(x*100,0)+' cm',vV:x=>fmt(x,2)+' m/s'};
  function outAll(){for(const k in outs){const o=$('#o-'+k);if(o)o.textContent=outs[k](v(k))}}
  function ro(rows){$('#readout').innerHTML=rows.map(r=>'<div><span>'+r[0]+'</span><b>'+r[1]+'</b></div>').join('')}
  function bars(ec,ep,em){const mx=Math.max(em,ec,ep,1e-9);$('#bEc').style.width=(100*Math.max(ec,0)/mx)+'%';$('#bEp').style.width=(100*Math.max(ep,0)/mx)+'%';$('#bEm').style.width=(100*em/mx)+'%'}
  function setMode(m){mode=m;T=0;$$('.lm').forEach(x=>x.setAttribute('aria-pressed',x.dataset.m===m));$$('.ctrls[data-c]').forEach(c=>c.hidden=c.dataset.c!==m);$('#ebars').hidden=!(m==='tir'||m==='ressort'||m==='vert'||m==='pendule'||m==='dome');resetSim()}
  $$('.lm').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.m)));
  $$('.ctrls input').forEach(i=>i.addEventListener('input',()=>{outAll();resetSim()}));
  ['tGo','cGo','rGo','vGo','pGo','iGo','dGo'].forEach(id=>$('#'+id).addEventListener('click',resetSim));
  let gT=9.81;$$('.tg').forEach(b=>b.addEventListener('click',()=>{gT=+b.dataset.g;$$('.tg').forEach(x=>x.setAttribute('aria-pressed',x===b));resetSim()}));

  let vMont='susp';$$('.vmt').forEach(b=>b.addEventListener('click',()=>{vMont=b.dataset.v;$$('.vmt').forEach(x=>x.setAttribute('aria-pressed',x===b));resetSim()}));
  $('#vL0').addEventListener('click',()=>{const e=$('#vD');e.value=Math.max(+e.min,-v('vM')*9.81/v('vK'));$('#vV').value=0;outAll();resetSim()});
  /* pendule : intégration */
  let pen=null, dome=null;
  function resetSim(){T=0;
    if(mode==='pendule'){pen={th:v('pT')*DEG,w:0,t:0,hist:[]}}
    if(mode==='dome'){const b=v('dB');dome={th:0,w:v('dV')/b,t:0,phase:0,x:0,y:0,vx:0,vy:0,thl:null,vl:null,trail:[]}}
  }
  function agm(a,b){for(let i=0;i<30;i++){const a1=(a+b)/2,b1=Math.sqrt(a*b);a=a1;b=b1}return a}

  function drawTir(){
    const g=gT,v0=v('tV'),al=v('tA')*DEG,h=v('tH'),s=Math.sin(al),c=Math.cos(al);
    const tf=(v0*s+Math.sqrt(v0*v0*s*s+2*g*h))/g, d=v0*c*tf, Hm=h+(s>0?v0*v0*s*s/(2*g):0), tm=s>0?v0*s/g:0;
    screen(lx,LW,LH,12,8);
    const ml=50,mb=40,sc=Math.min((LW-ml-30)/Math.max(d,1),(LH-mb-40)/Math.max(Hm,1)),ox=ml,oy=LH-mb;
    const P=t=>[ox+v0*c*t*sc, oy-(h+v0*s*t-g*t*t/2)*sc];
    lx.strokeStyle='rgba(140,190,200,.45)';lx.lineWidth=1.2;lx.beginPath();lx.moveTo(0,oy+.5);lx.lineTo(LW,oy+.5);lx.moveTo(ox+.5,oy);lx.lineTo(ox+.5,10);lx.stroke();
    const step=Math.pow(10,Math.floor(Math.log10(Math.max(d,Hm,1)/4)));label(lx,'1 carreau ≈ '+fmt(LW/12/sc,1)+' m',LW-190,22);
    const full=[];for(let k=0;k<=150;k++)full.push(P(tf*k/150));glowLine(lx,full,'rgba(240,178,58,.3)',1.4,[5,5]);
    if(h>0){lx.fillStyle='rgba(140,190,200,.25)';lx.fillRect(ox-14,oy-h*sc,14,h*sc)}
    const t=Math.min(T%(tf+1.2),tf);const done=[];for(let k=0;k<=60;k++)done.push(P(t*k/60));glowLine(lx,done,C1,2.2);
    const [x,y]=P(t),vx=v0*c,vy=v0*s-g*t,ks=Math.min(60/Math.max(v0,1),5);
    if(s>0){const [xs,ys]=P(tm);lx.setLineDash([4,4]);lx.strokeStyle='rgba(220,235,240,.4)';lx.beginPath();lx.moveTo(xs,ys);lx.lineTo(xs,oy);lx.stroke();lx.setLineDash([]);label(lx,'H',xs+5,(ys+oy)/2,CW)}
    arrow(lx,x,y,x+vx*ks,y,'rgba(240,178,58,.6)',1.6,[4,4]);arrow(lx,x,y,x,y-vy*ks,'rgba(240,178,58,.6)',1.6,[4,4]);
    arrow(lx,x,y,x+vx*ks,y-vy*ks,C1,2.8);arrow(lx,x,y,x,y+Math.min(g*ks,60),CR,2.6);dot(lx,x,y,7,C2);
    label(lx,'v⃗',x+vx*ks+6,y-vy*ks,C1);label(lx,'g⃗',x+8,y+Math.min(g*ks,60),CR);label(lx,'d',ox+d*sc-4,oy+22,CW);
    label(lx,'t = '+fmt(t,2)+' s',14,22);
    const vf=Math.hypot(vx,v0*s-g*tf), ang=Math.atan2(-(v0*s-g*tf),vx)/DEG;
    ro([['Durée du vol',fmt(tf,2)+' s'],['Portée d',fmt(d,2)+' m'],['Hauteur max H',fmt(Hm,2)+' m'],['vₓ (constante)',fmt(vx,2)+' m/s'],['v_y(t)',fmt(vy,2)+' m/s'],['Impact',fmt(vf,1)+' m/s à '+fmt(ang,0)+'° sous l’horizontale']]);
    const ec=.5*(vx*vx+vy*vy),ep=g*(h+v0*s*t-g*t*t/2);bars(ec,ep,ec+ep);
  }

  function drawCirc(){
    const R=v('cR'),w0=v('cW'),b=v('cB');screen(lx,LW,LH,12,8);
    if(T>25)T=0;const t=T,th=w0*t+.5*b*t*t,w=w0+b*t,sc=60,cx=LW*0.42,cy=LH/2;
    lx.strokeStyle='rgba(140,190,200,.45)';lx.beginPath();lx.moveTo(30,cy+.5);lx.lineTo(LW-30,cy+.5);lx.moveTo(cx+.5,20);lx.lineTo(cx+.5,LH-20);lx.stroke();
    lx.strokeStyle='rgba(240,178,58,.35)';lx.lineWidth=1.5;lx.setLineDash([5,5]);lx.beginPath();lx.arc(cx,cy,R*sc,0,7);lx.stroke();lx.setLineDash([]);
    const ux=Math.cos(th),uy=-Math.sin(th),tx=-Math.sin(th),ty=-Math.cos(th),x=cx+R*sc*ux,y=cy+R*sc*uy;
    lx.strokeStyle='rgba(220,235,240,.35)';lx.beginPath();lx.moveTo(cx,cy);lx.lineTo(x,y);lx.stroke();
    lx.strokeStyle='rgba(220,235,240,.6)';lx.beginPath();const thm=((th%PI2)+PI2)%PI2;lx.arc(cx,cy,26,0,-thm,true);lx.stroke();label(lx,'θ',cx+30,cy-8,CW);
    arrow(lx,x,y,x+ux*44,y+uy*44,C2,2);arrow(lx,x,y,x+tx*44,y+ty*44,C2,2);label(lx,'u⃗r',x+ux*50,y+uy*50,C2,13);label(lx,'u⃗θ',x+tx*52-8,y+ty*52,C2,13);
    const vv=R*w,kv=22;arrow(lx,x,y,x+tx*vv*kv,y+ty*vv*kv,C1,2.8);label(lx,'v⃗',x+tx*vv*kv+6,y+ty*vv*kv,C1);
    const an=R*w*w,at=R*b,ka=16;
    arrow(lx,x,y,x-ux*an*ka,y-uy*an*ka,'rgba(255,122,110,.6)',1.6,[4,4]);if(Math.abs(at)>1e-6)arrow(lx,x,y,x+tx*at*ka*4,y+ty*at*ka*4,'rgba(255,122,110,.6)',1.6,[4,4]);
    arrow(lx,x,y,x-ux*an*ka+tx*at*ka,y-uy*an*ka+ty*at*ka,CR,2.8);label(lx,'a⃗',x-ux*an*ka+tx*at*ka+6,y-uy*an*ka+ty*at*ka+14,CR);
    dot(lx,x,y,7,CW);dot(lx,cx,cy,3,CW);label(lx,'O',cx-16,cy+18,CW);
    label(lx,'t = '+fmt(t,1)+' s · 1 carreau = 1 m',14,22);
    ro([['θ̇ = ω',fmt(w,2)+' rad/s'],['v = Rθ̇',fmt(vv,2)+' m/s'],['aₙ = Rθ̇² (vers O)',fmt(an,2)+' m/s²'],['aₜ = Rθ̈',fmt(at,2)+' m/s²'],['|a⃗|',fmt(Math.hypot(an,at),2)+' m/s²'],['Mouvement',Math.abs(b)<1e-9?'uniforme, T = '+fmt(PI2/Math.abs(w0),2)+' s':(b*w>0?'accéléré':'décéléré')]]);
  }

  function drawRessort(){
    const k=v('rK'),m=v('rM'),x0=v('rX'),v0=v('rV'),w0=Math.sqrt(k/m),A=x0,B=v0/w0,Xm=Math.hypot(A,B);
    screen(lx,LW,LH,12,8);
    const X=t=>A*Math.cos(w0*t)+B*Math.sin(w0*t),t=T,x=X(t),xd=-A*w0*Math.sin(w0*t)+B*w0*Math.cos(w0*t);
    const sc=Math.min(700,230/Math.max(Xm,.01)),ex=LW*0.55,yb=110,wall=40;
    lx.fillStyle='rgba(140,190,200,.25)';lx.fillRect(wall-14,50,14,110);
    lx.strokeStyle='rgba(140,190,200,.5)';lx.beginPath();lx.moveTo(wall,160.5);lx.lineTo(LW-20,160.5);lx.stroke();
    const bx=ex+x*sc,n=14,sx=wall,len=bx-26-sx;const pts=[[sx,yb]];for(let i=1;i<n;i++)pts.push([sx+len*i/n,yb+(i%2?-14:14)]);pts.push([bx-26,yb]);glowLine(lx,pts,C2,2);
    lx.fillStyle='rgba(240,178,58,.25)';lx.strokeStyle=C1;lx.lineWidth=2;lx.fillRect(bx-26,yb-26,52,52);lx.strokeRect(bx-26,yb-26,52,52);
    lx.setLineDash([4,4]);lx.strokeStyle='rgba(220,235,240,.5)';lx.beginPath();lx.moveTo(ex,40);lx.lineTo(ex,172);lx.stroke();lx.setLineDash([]);label(lx,'O (équilibre)',ex-50,190,CW,12);
    arrow(lx,bx,yb-34,bx-x*sc*0.6,yb-34,CR,2.6);
    label(lx,'F⃗ = −kx u⃗ₓ',bx-40,yb-44,CR,13);
    // graphe x(t)
    const g0=215,gh=200,gm=g0+gh/2,tw=10,ts=(LW-60)/tw,t0=Math.max(0,t-tw);
    lx.strokeStyle='rgba(140,190,200,.45)';lx.beginPath();lx.moveTo(40,gm+.5);lx.lineTo(LW-10,gm+.5);lx.moveTo(40.5,g0);lx.lineTo(40.5,g0+gh);lx.stroke();
    label(lx,'x(t)',46,g0+14,C1,13);label(lx,'t',LW-22,gm-6,CW,13);
    const ys=(gh/2-10)/Math.max(Xm,.01),gp=[];for(let s=t0;s<=t;s+=0.02)gp.push([40+(s-t0)*ts,gm-X(s)*ys]);if(gp.length>1)glowLine(lx,gp,C1,2.2);
    dot(lx,40+(t-t0)*ts,gm-x*ys,5,C1);
    lx.setLineDash([3,5]);lx.strokeStyle='rgba(220,235,240,.3)';[gm-Xm*ys,gm+Xm*ys].forEach(yy=>{lx.beginPath();lx.moveTo(40,yy);lx.lineTo(LW-10,yy);lx.stroke()});lx.setLineDash([]);
    label(lx,'+Xm',8,gm-Xm*ys+4,CW,11);label(lx,'−Xm',8,gm+Xm*ys+4,CW,11);
    const T0=PI2/w0;
    ro([['ω₀ = √(k/m)',fmt(w0,2)+' rad/s'],['T₀ = 2π√(m/k)',fmt(T0,2)+' s'],['A = x(0) ; B = ẋ(0)/ω₀',fmt(A*100,1)+' ; '+fmt(B*100,1)+' cm'],['Amplitude Xm',fmt(Xm*100,1)+' cm'],['v max = Xm ω₀',fmt(Xm*w0,2)+' m/s'],['Em = ½kXm²',fmt(.5*k*Xm*Xm,3)+' J']]);
    bars(.5*m*xd*xd,.5*k*x*x,.5*k*Xm*Xm);
  }

  function zig(ctx,x,y1,y2,n,amp,col){const pts=[[x,y1]],L=y2-y1;for(let i=1;i<n;i++)pts.push([x+(i%2?-amp:amp),y1+L*i/n]);pts.push([x,y2]);glowLine(ctx,pts,col,2)}
  function drawVert(){
    const k=v('vK'),m=v('vM'),D=v('vD'),v0=v('vV'),g=9.81,L0=0.6,w0=Math.sqrt(k/m),B=v0/w0,A=Math.hypot(D,B),dl=m*g/k,susp=vMont==='susp';
    const Leq=susp?L0+dl:L0-dl,t=T,y=D*Math.cos(w0*t)+B*Math.sin(w0*t),yd=-D*w0*Math.sin(w0*t)+B*w0*Math.cos(w0*t);
    screen(lx,LW,LH,12,8);
    const hb=18,top=30,floor=410,sc=Math.min(430,330/(susp?Leq+A+0.02:Math.max(Leq,0)+A+0.05)),cx=150;
    const eqPix=susp?top+Leq*sc+hb:floor-Leq*sc-hb,l0Pix=eqPix-dl*sc;
    let Lnow=susp?Leq+y:Leq-y;const crushed=Lnow<0.02;if(crushed)Lnow=0.02;
    const yc=susp?top+Lnow*sc+hb:floor-Lnow*sc-hb;
    lx.fillStyle='rgba(140,190,200,.25)';
    if(susp){lx.fillRect(cx-60,top-12,120,12);zig(lx,cx,top,yc-hb,16,13,C2)}else{lx.fillRect(cx-60,floor,120,12);zig(lx,cx,yc+hb,floor,16,13,C2)}
    lx.fillStyle='rgba(240,178,58,.25)';lx.strokeStyle=C1;lx.lineWidth=2;lx.fillRect(cx-26,yc-hb,52,2*hb);lx.strokeRect(cx-26,yc-hb,52,2*hb);
    lx.setLineDash([5,5]);lx.lineWidth=1;
    lx.strokeStyle='rgba(220,235,240,.45)';lx.beginPath();lx.moveTo(20,l0Pix+.5);lx.lineTo(LW-10,l0Pix+.5);lx.stroke();
    lx.strokeStyle='rgba(63,197,210,.75)';lx.beginPath();lx.moveTo(20,eqPix+.5);lx.lineTo(LW-10,eqPix+.5);lx.stroke();lx.setLineDash([]);
    label(lx,'ℓ₀ (à vide)',LW-110,l0Pix-6,CW,12);label(lx,'équilibre',LW-110,eqPix+(dl*sc<18?16:-6),C2,12);
    const fs=45/(m*g),Fup=susp?k*(Lnow-L0):k*(L0-Lnow);
    arrow(lx,cx+34,yc,cx+34,yc+m*g*fs,CR,2.4);label(lx,'P⃗',cx+40,yc+m*g*fs,CR,13);
    if(Math.abs(Fup*fs)>3){arrow(lx,cx-34,yc,cx-34,yc-Fup*fs,C2,2.6);label(lx,'F⃗',cx-58,yc-Fup*fs+(Fup>0?10:0),C2,13)}
    label(lx,susp?'suspendue · axe vers le bas : ℓéq = ℓ₀ + mg/k':'posée · axe vers le haut : ℓéq = ℓ₀ − mg/k',14,LH-10,CW,12);
    if(crushed)label(lx,'ressort écrasé : modèle invalide',14,22,CR,13);
    const gx=300,gw=LW-gx-20,tw=4,ts=gw/tw,t0=Math.max(0,t-tw);
    lx.strokeStyle='rgba(140,190,200,.45)';lx.beginPath();lx.moveTo(gx+.5,40);lx.lineTo(gx+.5,LH-30);lx.stroke();
    label(lx,'écart à l’équilibre (bas = +)',gx+8,52,C1,12);label(lx,'t',LW-18,eqPix+16,CW,13);
    const gp=[];for(let s=t0;s<=t;s+=0.02)gp.push([gx+(s-t0)*ts,eqPix+(D*Math.cos(w0*s)+B*Math.sin(w0*s))*sc]);if(gp.length>1)glowLine(lx,gp,C1,2.2);
    dot(lx,gx+(t-t0)*ts,eqPix+y*sc,5,C1);
    lx.setLineDash([2,4]);lx.strokeStyle='rgba(240,178,58,.35)';lx.beginPath();lx.moveTo(cx+30,yc+.5);lx.lineTo(gx+(t-t0)*ts,eqPix+y*sc+.5);lx.stroke();lx.setLineDash([]);
    const rows=[[susp?'ℓéq = ℓ₀ + mg/k':'ℓéq = ℓ₀ − mg/k',fmt(Leq*100,1)+' cm'],['mg/k (décalage)',fmt(dl*100,1)+' cm'],['ω₀ = √(k/m)',fmt(w0,2)+' rad/s · T₀ = '+fmt(PI2/w0,2)+' s'],['Amplitude Zm',fmt(A*100,1)+' cm']];
    if(susp)rows.push(['ℓ max = ℓéq + Zm',fmt((Leq+A)*100,1)+' cm'],['F max = mg + kZm',fmt(m*g+k*A,2)+' N']);
    else rows.push(['Balle posée : contact si Zm ≤ mg/k',A<=dl+1e-9?'oui':'non, elle décolle'],['ℓ min = ℓéq − Zm',fmt((Leq-A)*100,1)+' cm']);
    ro(rows);bars(.5*m*yd*yd,.5*k*y*y,.5*k*A*A);
  }
  function drawPendule(dt){
    const L=v('pL'),g=9.81,th0=v('pT')*DEG,w0=Math.sqrt(g/L);
    if(!pen)resetSim();
    const f=(th)=>-(g/L)*Math.sin(th);let h=1/240;let n=Math.max(1,Math.round(dt/h));if(n>40)n=40;
    for(let i=0;i<n;i++){const a1=pen.w,b1=f(pen.th),a2=pen.w+b1*h/2,b2=f(pen.th+a1*h/2),a3=pen.w+b2*h/2,b3=f(pen.th+a2*h/2),a4=pen.w+b3*h,b4=f(pen.th+a3*h);pen.th+=h*(a1+2*a2+2*a3+a4)/6;pen.w+=h*(b1+2*b2+2*b3+b4)/6;pen.t+=h}
    pen.hist.push([pen.t,pen.th]);while(pen.hist.length&&pen.hist[0][0]<pen.t-8)pen.hist.shift();
    screen(lx,LW,LH,12,8);
    const px=190,py=205,sc=92;const lin=th0*Math.cos(w0*pen.t);
    lx.fillStyle='rgba(140,190,200,.3)';lx.fillRect(px-40,py-6,80,6);
    lx.setLineDash([4,4]);lx.strokeStyle='rgba(220,235,240,.3)';lx.beginPath();lx.moveTo(px,py);lx.lineTo(px,py+L*sc+20);lx.stroke();
    const qx=px+L*sc*Math.sin(lin),qy=py+L*sc*Math.cos(lin);lx.strokeStyle='rgba(63,197,210,.55)';lx.beginPath();lx.moveTo(px,py);lx.lineTo(qx,qy);lx.stroke();lx.setLineDash([]);
    lx.strokeStyle='rgba(63,197,210,.6)';lx.lineWidth=1.5;lx.beginPath();lx.arc(qx,qy,9,0,7);lx.stroke();
    const mx=px+L*sc*Math.sin(pen.th),my=py+L*sc*Math.cos(pen.th);
    lx.strokeStyle=CW;lx.lineWidth=1.8;lx.beginPath();lx.moveTo(px,py);lx.lineTo(mx,my);lx.stroke();dot(lx,mx,my,10,C1);
    const Tn=g*(3*Math.cos(pen.th)-2*Math.cos(th0));
    const ux=Math.sin(pen.th),uy=Math.cos(pen.th);arrow(lx,mx,my,mx-ux*Tn*5,my-uy*Tn*5,C2,2.2);arrow(lx,mx,my,mx,my+g*5,CR,2.2);
    label(lx,'T⃗',mx-ux*Tn*5-18,my-uy*Tn*5,C2,13);label(lx,'P⃗',mx+6,my+g*5,CR,13);
    // traces
    const gx=400,gw=LW-gx-15,gm=LH/2,ga=170,ts=gw/8,t0=Math.max(0,pen.t-8),amp=Math.max(th0,.01);
    lx.strokeStyle='rgba(140,190,200,.45)';lx.beginPath();lx.moveTo(gx,gm+.5);lx.lineTo(gx+gw,gm+.5);lx.moveTo(gx+.5,gm-ga-10);lx.lineTo(gx+.5,gm+ga+10);lx.stroke();
    const real=pen.hist.map(p=>[gx+(p[0]-t0)*ts,gm-p[1]/amp*ga]);if(real.length>1)glowLine(lx,real,C1,2.2);
    const lp=[];for(let s=t0;s<=pen.t;s+=0.03)lp.push([gx+(s-t0)*ts,gm-Math.cos(w0*s)*ga]);if(lp.length>1)glowLine(lx,lp,'rgba(63,197,210,.75)',1.6,[5,4]);
    label(lx,'θ(t) réel',gx+8,24,C1,13);label(lx,'θ₀cos(ω₀t)',gx+120,24,C2,13);label(lx,'+θ₀',gx-36,gm-ga+4,CW,11);label(lx,'−θ₀',gx-36,gm+ga+4,CW,11);
    const T0=PI2/w0,k=Math.sin(th0/2),Tex=th0<Math.PI-1e-6?2*Math.PI*Math.sqrt(L/g)/agm(1,Math.sqrt(1-k*k)):Infinity;
    const vex=Math.sqrt(2*g*L*(1-Math.cos(th0)));
    ro([['T₀ = 2π√(ℓ/g)',fmt(T0,3)+' s'],['Période réelle',isFinite(Tex)?fmt(Tex,3)+' s (+'+fmt(100*(Tex/T0-1),1)+' %)':'∞'],['v max exacte',fmt(vex,2)+' m/s'],['v max linéarisée θ₀√(gℓ)',fmt(th0*Math.sqrt(g*L),2)+' m/s'],['Tension au point bas',fmt(3-2*Math.cos(th0),2)+' × mg'],['Fil tendu ?',Math.cos(th0)<0?'non au départ (T < 0) : il faudrait une tige':'oui, T ≥ 0']]);
    const ec=.5*(L*pen.w)**2,ep=g*L*(1-Math.cos(pen.th));bars(ec,ep,g*L*(1-Math.cos(th0)));
  }

  function drawPlan(){
    const th=v('iT')*DEG,ms=v('iS'),md=v('iD'),g=9.81;screen(lx,LW,LH,12,8);
    const L=8,x0=60,y0=LH-50,sc=Math.min((LW-120)/(L*Math.cos(th)+.01),(LH-110)/(L*Math.sin(th)+.01),75);
    const topx=x0+L*Math.cos(th)*sc,topy=y0-L*Math.sin(th)*sc;
    lx.fillStyle='rgba(140,190,200,.18)';lx.beginPath();lx.moveTo(x0,y0);lx.lineTo(topx,y0);lx.lineTo(topx,topy);lx.closePath();lx.fill();
    lx.strokeStyle='rgba(140,190,200,.6)';lx.lineWidth=1.5;lx.beginPath();lx.moveTo(x0-30,y0+.5);lx.lineTo(LW-20,y0+.5);lx.moveTo(x0,y0);lx.lineTo(topx,topy);lx.stroke();
    lx.strokeStyle=CW;lx.beginPath();lx.arc(x0,y0,46,-th,0);lx.stroke();label(lx,'θ',x0+52,y0-8,CW);
    const slides=Math.tan(th)>ms+1e-9;let a=slides?g*(Math.sin(th)-md*Math.cos(th)):0;const blocked=slides&&a<=0;if(blocked)a=0;
    const tmax=a>0?Math.sqrt(2*(L-1.2)/a):Infinity;let t=T;if(a>0&&t>tmax+1){T=0;t=0}
    const s=a>0?Math.min(.5*a*t*t,L-1.2):0, pos=L-.6-s;
    const cx=x0+pos*Math.cos(th)*sc,cy=y0-pos*Math.sin(th)*sc;
    lx.save();lx.translate(cx,cy);lx.rotate(-th);lx.fillStyle='rgba(240,178,58,.3)';lx.strokeStyle=C1;lx.lineWidth=2;lx.fillRect(-24,-30,48,30);lx.strokeRect(-24,-30,48,30);lx.restore();
    const nx=-Math.sin(th),ny=-Math.cos(th),mx=cx+nx*15,my=cy+ny*15,kf=6.5;
    const RN=g*Math.cos(th),RT=slides?(blocked?g*Math.sin(th):md*RN):g*Math.sin(th);
    arrow(lx,mx,my,mx,my+g*kf,CR,2.6);label(lx,'P⃗',mx+6,my+g*kf,CR);
    arrow(lx,mx,my,mx+nx*RN*kf,my+ny*RN*kf,C2,2.6);label(lx,'R⃗ₙ',mx+nx*RN*kf-28,my+ny*RN*kf,C2);
    const ux=Math.cos(th),uy=-Math.sin(th);if(RT>1e-6){arrow(lx,mx,my,mx+ux*RT*kf,my+uy*RT*kf,CG,2.6);label(lx,'R⃗ₜ',mx+ux*RT*kf+6,my+uy*RT*kf-4,CG)}
    label(lx,slides?(blocked?'μd ≥ tan θ : le frottement de glissement l’arrêterait, la brique ne démarre pas':'la brique glisse'):'la brique reste immobile',14,22,slides&&!blocked?C1:CW);
    ro([['tan θ',fmt(Math.tan(th),3)],['Seuil μs',fmt(ms,2)+' (θc = '+fmt(Math.atan(ms)/DEG,1)+'°)'],['Rₙ / mg = cos θ',fmt(Math.cos(th),3)],['Rₜ / mg',fmt(RT/g,3)+(slides&&!blocked?' = μd cos θ':' = sin θ')],['Accélération',fmt(a,2)+' m/s²'],['État',slides?(blocked?'bloquée':'glissement'):'équilibre']]);
  }

  function drawDome(dt){
    const b=v('dB'),v0=v('dV'),g=9.81;if(!dome)resetSim();
    const cosl=(2+v0*v0/(g*b))/3;
    let n=Math.max(1,Math.min(40,Math.round(dt*240))),h=dt/n;
    for(let i=0;i<n;i++){
      if(dome.phase===0){const RN=g*Math.cos(dome.th)-b*dome.w*dome.w;
        if(RN<=0){dome.phase=1;dome.thl=dome.th;dome.vl=b*dome.w;dome.x=b*Math.sin(dome.th);dome.y=b*Math.cos(dome.th);dome.vx=dome.vl*Math.cos(dome.th);dome.vy=-dome.vl*Math.sin(dome.th);continue}
        dome.w+=(g/b)*Math.sin(dome.th)*h;dome.th+=dome.w*h;}
      else if(dome.phase===1){dome.vy-=g*h;dome.x+=dome.vx*h;dome.y+=dome.vy*h;if(dome.y<=0){dome.y=0;dome.phase=2;dome.t2=0}}
      else {dome.t2+=h;if(dome.t2>1.5){resetSim();return}}
      dome.t+=h;
    }
    screen(lx,LW,LH,12,8);
    const sc=270/b,cx=230,cy=LH-60;
    lx.strokeStyle='rgba(140,190,200,.55)';lx.lineWidth=1.5;lx.beginPath();lx.moveTo(20,cy+.5);lx.lineTo(LW-20,cy+.5);lx.stroke();
    lx.fillStyle='rgba(140,190,200,.18)';lx.beginPath();lx.moveTo(cx,cy);lx.arc(cx,cy,b*sc,-Math.PI/2,0);lx.closePath();lx.fill();
    lx.strokeStyle='rgba(140,190,200,.7)';lx.beginPath();lx.arc(cx,cy,b*sc,-Math.PI/2,0);lx.stroke();
    const al=Math.acos(Math.min(1,cosl));lx.setLineDash([4,4]);lx.strokeStyle='rgba(240,178,58,.6)';lx.beginPath();lx.moveTo(cx,cy);lx.lineTo(cx+b*sc*Math.sin(al)*1.08,cy-b*sc*Math.cos(al)*1.08);lx.stroke();lx.setLineDash([]);
    label(lx,'θl = '+fmt(al/DEG,1)+'°',cx+b*sc*Math.sin(al)*1.1+4,cy-b*sc*Math.cos(al)*1.1,C1,13);dot(lx,cx,cy,3,CW);label(lx,'O',cx-16,cy+18,CW);
    let X,Y,th=dome.th,RN=0;
    if(dome.phase===0){X=b*Math.sin(th);Y=b*Math.cos(th);RN=g*Math.cos(th)-b*dome.w*dome.w}else{X=dome.x;Y=dome.y}
    const px=cx+X*sc,py=cy-Y*sc;dome.trail.push([px,py]);if(dome.trail.length>600)dome.trail.shift();
    glowLine(lx,dome.trail,'rgba(240,178,58,.6)',1.6);
    if(dome.phase===0){const ux=Math.sin(th),uy=-Math.cos(th);arrow(lx,px,py,px+ux*RN*7,py+uy*RN*7,C2,2.6);label(lx,'R⃗ₙ',px+ux*RN*7+6,py+uy*RN*7,C2,13)}
    arrow(lx,px,py,px,py+g*7,CR,2.4);dot(lx,px,py,8,C1);
    label(lx,dome.phase===0?'contact : Rₙ > 0':dome.phase===1?'décollé : chute libre':'au sol',14,22,dome.phase===0?C2:C1);
    const vv=dome.phase===0?b*dome.w:Math.hypot(dome.vx,dome.vy),ep=g*Y;
    ro([['θ actuel',dome.phase===0?fmt(th/DEG,1)+'°':'—'],['Rₙ / m',dome.phase===0?fmt(RN,2)+' N/kg':'0'],['cos θl = (2 + v₀²/gb)/3',fmt(Math.min(1,cosl),3)],['Angle de décollage',fmt(al/DEG,1)+'°'],['Vitesse au décollage',fmt(Math.sqrt(v0*v0+2*g*b*(1-Math.min(1,cosl))),2)+' m/s'],['Vitesse actuelle',fmt(vv,2)+' m/s']]);
    bars(.5*vv*vv,ep,.5*v0*v0+g*b);
  }

  function loop(ts){const dt=last?Math.min((ts-last)/1000,0.05):0;last=ts;
    if(labActive){if(!reduce)T+=dt;
      if(mode==='tir')drawTir();else if(mode==='circ')drawCirc();else if(mode==='ressort')drawRessort();else if(mode==='vert')drawVert();else if(mode==='pendule')drawPendule(reduce?0:dt);else if(mode==='plan')drawPlan();else drawDome(reduce?0:dt);}
    requestAnimationFrame(loop)}
  outAll();show();setMode('tir');requestAnimationFrame(loop);

})();
