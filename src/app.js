(function(){
const root=document.getElementById('root'),WA='https://wa.me/5574988434803',TZ='America/Bahia';
let db=null,me=null,auth='unknown',subbed=false,calls=[],tables={},orders=[],sel=null,timer=null,unsubs=[],staffUnsubs=[],tab='atend',menuRows=[],store=null,hooks={},lastOpen=null,watched=false,io=null,off=0,cart={},its={},ctls={};
const NOW=()=>Date.now()+off;
const byId=i=>document.getElementById(i);
const money=n=>n==null?'consulte':'R$ '+(+n).toFixed(2).replace('.',',');
const ft=t=>{const s=Math.max(0,Math.floor((NOW()-t)/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const uid=()=>(window.crypto&&crypto.randomUUID)?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(16).slice(2);
const sid=()=>Math.random().toString(36).slice(2,8);
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const fail=e=>alert('Não foi possível salvar: '+(e&&e.message||e));
const SV='<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
const ICON={garcom:SV+'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',conta:SV+'<path d="M4 2v20l3-2 2 2 3-2 3 2 2-2 3 2V2z"/><path d="M8 7h8M8 11h8M8 15h5"/></svg>'};
function h(t,a,...k){const e=document.createElement(t);for(const x in a||{}){const v=a[x];if(x==='class')e.className=v;else if(x.slice(0,2)==='on')e.addEventListener(x.slice(2),v);else e.setAttribute(x,v)}for(const c of k.flat())if(c!=null&&c!==false)e.append(c.nodeType?c:document.createTextNode(String(c)));return e}
const fld=(l,el)=>h('div',{class:'fld'},h('label',null,l),el);
const tm=(pre,t)=>[pre,h('span',{'data-t':t},ft(t))];
const since=(c,f,ts)=>{const q=db.collection(c);return q.since?q.since(f,ts):q.where(f,'>=',ts)};
const stock=(id,d)=>{if(db&&db.rpc)db.rpc('adjust_stock',{item:id,delta:d}).catch(()=>{})};
function overlay(label,...kids){const o=h('div',{class:'ov',onclick:e=>{if(e.target===o)o.remove()},onkeydown:e=>{if(e.key==='Escape')o.remove()}},h('div',{class:'sh',role:'dialog','aria-modal':'true','aria-label':label},...kids));document.body.append(o);return o}
const shh=(t,o)=>h('div',{class:'shh'},h('h2',null,t),h('button',{class:'x','aria-label':'Fechar',onclick:()=>o.remove()},'×'));

/* ---------- aplicativo: som, vibração, tela ligada, instalação, conexão ---------- */
let actx=null,soundOn=true,seenC=null,seenO=null,wl=null,installEv=null;
try{soundOn=localStorage.getItem('clay-sound')!=='off'}catch(e){}
function unlockAudio(){try{if(!actx)actx=new(window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume()}catch(e){}}
addEventListener('pointerdown',unlockAudio);
function beep(){if(!soundOn||!actx)return;try{[[880,0],[1175,.18]].forEach(p=>{const t=actx.currentTime+p[1],o=actx.createOscillator(),g=actx.createGain();o.type='sine';o.frequency.value=p[0];g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.35,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.16);o.connect(g);g.connect(actx.destination);o.start(t);o.stop(t+.18)})}catch(e){}}
function buzz(){try{if(navigator.vibrate)navigator.vibrate([200,100,200])}catch(e){}}
function alertNew(){beep();buzz()}
async function awake(on){try{if(on&&!wl&&navigator.wakeLock){wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>{wl=null})}else if(!on&&wl){const w=wl;wl=null;await w.release()}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&route().v==='equipe'&&auth==='in')awake(true)});
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e});
addEventListener('appinstalled',()=>{installEv=null});
function howSheet(){
 const o=overlay('Instalar o aplicativo');o.firstChild.append(shh('Instalar o aplicativo',o),
  h('p',null,h('b',null,'iPhone ou iPad (Safari): '),'toque em Compartilhar (o quadrado com uma seta para cima) e escolha Adicionar à Tela de Início.'),
  h('p',null,h('b',null,'Android (Chrome): '),'toque nos três pontinhos e escolha Instalar app (ou Adicionar à tela inicial).'),
  h('p',null,h('b',null,'Computador (Chrome ou Edge): '),'clique no ícone de instalar, no fim da barra de endereço.'));
}
function installApp(){if(installEv){installEv.prompt();installEv.userChoice.finally(()=>{installEv=null})}else howSheet()}
const net=h('div',{class:'net',role:'status'},'Sem internet. Os chamados e pedidos podem não chegar.');
document.body.append(net);
const setNet=()=>net.classList.toggle('show',!navigator.onLine);
addEventListener('online',setNet);addEventListener('offline',setNet);setNet();

/* ---------- cardápio (itens originais + alterações do dono) ---------- */
const BUILT={};MENU.forEach(c=>c.i.forEach(x=>{BUILT[x.id]=x}));
const CATS0=MENU.map(c=>({k:c.k,t:c.t,s:c.s})),isBuiltCat=k=>CATS0.some(c=>c.k===k);
const imgSrc=it=>it.u||(it.m?IMG[it.m]:'');
function cats(){const o=(store&&store.cats)||{};return CATS0.map(c=>o[c.k]?{k:c.k,t:o[c.k].t||c.t,s:o[c.k].s==null?c.s:o[c.k].s}:c).concat(Object.keys(o).filter(k=>!isBuiltCat(k)).map(k=>({k:k,t:o[k].t,s:o[k].s||''})))}
const catKitchen=k=>{const o=store&&store.cats&&store.cats[k];return o&&o.kitchen!=null?!!o.kitchen:(k==='cozinha'||k==='espetinho')};
function rowItem(r){const b=BUILT[r.id];return{id:r.id,cat:r.cat,n:r.name,s:r.small||'',p:r.price==null?null:+r.price,c:r.cost==null?null:+r.cost,st:r.stock==null?null:+r.stock,u:r.img_url||'',m:(b&&r.img_url==null)?b.m:'',a:r.available!==false,d:!!r.deleted}}
function menu(){
 const by={};menuRows.forEach(r=>{by[r.id]=rowItem(r)});
 const all=[];MENU.forEach(c=>c.i.forEach(x=>{all.push(by[x.id]||{id:x.id,cat:c.k,n:x.n,s:x.s,p:x.p,c:null,st:null,u:'',m:x.m,a:true,d:false})}));
 menuRows.forEach(r=>{if(!BUILT[r.id])all.push(by[r.id])});
 return cats().map(c=>({k:c.k,t:c.t,s:c.s,i:all.filter(x=>x.cat===c.k&&!x.d)}));
}

/* ---------- horário e status da loja ---------- */
const DEF={mode:'auto',days:[2,3,4,5,6,0],from:'17:00',to:'23:00',tables:24},DN=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'],ORD=[1,2,3,4,5,6,0];
const S=()=>Object.assign({},DEF,store||{}),nTables=()=>Math.max(1,Math.min(99,+S().tables||24));
const tmin=s=>{const a=s.split(':');return +a[0]*60+(+a[1]||0)};
const hm=s=>s.replace(':','h');
function bahia(ts){const p=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',weekday:'short',hourCycle:'h23'}).formatToParts(new Date(ts)),g=t=>p.find(x=>x.type===t).value;return{date:g('year')+'-'+g('month')+'-'+g('day'),dow:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(g('weekday')),min:(+g('hour'))*60+(+g('minute'))}}
function scheduleOpen(ts){const s=S(),b=bahia(ts),f=tmin(s.from),t=tmin(s.to);if(t>f)return s.days.includes(b.dow)&&b.min>=f&&b.min<t;return(s.days.includes(b.dow)&&b.min>=f)||(s.days.includes((b.dow+6)%7)&&b.min<t)}
function isOpen(){const s=S();return s.mode==='open'?true:s.mode==='closed'?false:scheduleOpen(NOW())}
function dayEnded(){const s=S();if(s.mode==='open'||scheduleOpen(NOW()))return false;const b=bahia(NOW()),f=tmin(s.from),t=tmin(s.to);return t>f?b.min>=t:(b.min>=t&&b.min<f)}
const dayKey=ts=>bahia(ts-6*3600000).date;
const dayStart=k=>new Date(k+'T06:00:00-03:00').getTime();
const fmtDay=k=>k.split('-').reverse().join('/');
function dayLabel(days){const ix=ORD.map((d,i)=>days.includes(d)?i:-1).filter(i=>i>=0);if(!ix.length)return'Sem dias definidos';if(ix.length===7)return'Todos os dias';const run=ix.every((v,i)=>i===0||v===ix[i-1]+1);if(run&&ix.length>2)return DN[ORD[ix[0]]]+' a '+DN[ORD[ix[ix.length-1]]];return ix.map(i=>DN[ORD[i]]).join(', ')}

function tick(){document.querySelectorAll('[data-t]').forEach(e=>{e.textContent=ft(+e.dataset.t)});const o=isOpen();if(o!==lastOpen){lastOpen=o;if(hooks.shared)hooks.shared()}}
function route(){const m=location.hash.match(/^#mesa-(\d{1,2})(?:-([a-z0-9]{4,12}))?$/i);return location.hash==='#equipe'?{v:'equipe'}:{v:'cliente',mesa:m?+m[1]:null,code:m&&m[2]?m[2]:null}}
function render(){hooks={};lastOpen=isOpen();clearInterval(timer);unsubs.forEach(u=>{try{u()}catch(e){}});unsubs=[];const r=route();if(r.v!=='equipe'){awake(false);document.title='Clay Lanches';closeTV()}root.replaceChildren();if(r.v==='equipe')equipe();else cliente(r.mesa,r.code);timer=setInterval(tick,1000)}
function watchShared(){
 if(watched||!db)return;watched=true;
 db.collection('menu_items').onSnapshot(s=>{menuRows=s.docs.map(d=>Object.assign({id:d.id},d.data()));if(hooks.shared)hooks.shared()},()=>{});
 db.doc('settings/store').onSnapshot(s=>{store=s.exists?(s.data().data||null):null;if(hooks.shared)hooks.shared()},()=>{});
 if(db.rpc)db.rpc('server_now').then(v=>{if(v)off=+v-Date.now()}).catch(()=>{});
}

/* ---------- tela do cliente ---------- */
const sec=(t,...l)=>h('div',{class:'abs'},h('h3',null,t),...l.map(x=>h('p',null,x)));
function aboutSheet(){
 const s=S(),open=isOpen();
 const o=h('div',{class:'abf',role:'dialog','aria-modal':'true','aria-label':'Sobre a lanchonete',onkeydown:e=>{if(e.key==='Escape')o.remove()}},
  h('div',{class:'abh'},h('button',{class:'x','aria-label':'Voltar',onclick:()=>o.remove()},'←'),h('b',null,'Sobre a lanchonete')),
  h('div',{class:'abc'},
   h('div',{class:'abs'},h('h2',null,'Clay lanches'),h('div',{class:'pills'},h('span',{class:'p0'},'Bar & Restaurante'),h('span',{class:'p0 '+(open?'on':'off')},open?'Aberta agora':'Fechada agora'))),
   sec('Endereço','Avenida dos Colonos, 01 · Maniçoba, Juazeiro/BA'),
   sec('Horário de funcionamento',dayLabel(s.days),hm(s.from)+' às '+hm(s.to)),
   sec('Formas de pagamento','Pagamento na mesa','Débito','Crédito','Dinheiro'),
   h('div',{class:'abs'},h('h3',null,'Contato'),h('p',null,h('a',{href:'tel:+5574988434803'},'(74) 98843-4803')),h('p',null,h('a',{href:'https://www.instagram.com/claylanches',target:'_blank',rel:'noopener'},'@claylanches')))),
  h('button',{class:'bk',onclick:()=>o.remove()},'Voltar para o cardápio'));
 document.body.append(o);o.querySelector('.x').focus();
}
function mesaSheet(cur){
 const o=overlay('Escolher mesa');o.firstChild.append(shh('Qual é a sua mesa?',o),h('p',{class:'mut'},'Toque no número que está na sua mesa.'),
  h('div',{class:'mg'},Array.from({length:nTables()},(_,i)=>h('button',{class:'mn'+(cur===i+1?' on':''),onclick:()=>{o.remove();location.hash='mesa-'+(i+1)}},i+1))));
 o.querySelector('.mn').focus();
}
const cartCount=()=>Object.values(cart).reduce((a,x)=>a+x.q,0),cartTotal=()=>Object.values(cart).reduce((a,x)=>a+(x.it.p||0)*x.q,0);
function paintCtl(id){
 const c=ctls[id],it=its[id];if(!c||!it)return;const q=cart[id]?cart[id].q:0;
 c.replaceChildren(...(q?[h('button',{class:'qb','aria-label':'Menos um '+it.n,onclick:()=>setQ(it,q-1)},'−'),h('b',null,q),h('button',{class:'qb','aria-label':'Mais um '+it.n,onclick:()=>setQ(it,q+1)},'+')]:[h('button',{class:'qb add','aria-label':'Adicionar '+it.n,onclick:()=>setQ(it,1)},'+')]));
}
function setQ(it,q){if(q<=0)delete cart[it.id];else cart[it.id]={it:it,q:q};paintCtl(it.id);if(hooks.cart)hooks.cart()}
function item(it){
 const src=imgSrc(it),canOrder=!!db&&it.a&&it.p!=null;
 let ctl=null;if(canOrder){its[it.id]=it;ctl=h('span',{class:'cc2'});ctls[it.id]=ctl;paintCtl(it.id)}
 return h('div',{class:'i'+(it.a?'':' un')},src?h('img',{src:src,alt:'',loading:'lazy'}):null,h('div',{class:'t'},it.n,it.s?h('small',null,it.s):null),
  h('div',{class:'rt'},it.a?h('span',{class:'pr'},money(it.p)):h('span',{class:'tgx'},'Indisponível'),ctl));
}
const T={garcom:{ti:'Chamar garçom',ok:'Garçom a caminho',txt:'chamar o garçom'},conta:{ti:'Pedir a conta',ok:'Garçom a caminho com a conta',txt:'pedir a conta'}};
const OS={novo:'Pedido enviado. Aguardando o garçom confirmar.',confirmado:'Pedido confirmado. Está sendo preparado.',pronto:'Seu pedido está pronto. O garçom está levando.',entregue:'Entregue. Bom apetite!',recusado:'O garçom não pôde aceitar o pedido. Chame o garçom.'};
function cliente(mesa,code){
 const st=h('div',{class:'st','aria-live':'polite'}),SC={garcom:null,conta:null},cells={garcom:h('div',{class:'act'}),conta:h('div',{class:'act'})};
 const head=h('div',{class:'top0'}),chips=h('div',{class:'chips'}),mainEl=h('main'),ordEl=h('div'),cartEl=h('div');
 let mine=[];
 const id=t=>'calls/mesa-'+mesa+'-'+t,bad=e=>/codigo/.test((e&&e.message)||'');
 const wa=t=>st.replaceChildren('Não conseguimos avisar o painel. ',h('a',{href:WA+'?text='+encodeURIComponent('Mesa '+mesa+': quero '+T[t].txt),target:'_blank',rel:'noopener'},'Enviar pelo WhatsApp'));
 async function pedir(t){
  if(!mesa){st.textContent='Escolha sua mesa primeiro.';mesaSheet(null);return}
  if(!isOpen()){st.textContent='A lanchonete está fechada no momento.';return}
  if(!db){wa(t);return}
  try{await db.doc(id(t)).set({mesa:mesa,tipo:t,at:NOW(),status:'aguardando',code:code||null})}catch(e){if(bad(e))st.textContent='Escaneie o QR code da sua mesa para chamar o garçom.';else wa(t)}
 }
 async function sendOrder(note,say){
  if(!mesa){say('Escolha sua mesa primeiro.');return false}
  if(!isOpen()){say('A lanchonete está fechada no momento.');return false}
  const items=Object.values(cart).map(x=>({id:x.it.id,n:x.it.n+(x.it.s?' ('+x.it.s+')':''),p:x.it.p,c:x.it.c,q:x.q,k:x.it.cat}));
  try{await db.doc('orders/'+uid()).set({mesa:mesa,at:NOW(),items:items,note:note,status:'novo',src:'cliente',code:code||null});cart={};Object.keys(ctls).forEach(paintCtl);paintCart();return true}
  catch(e){say(bad(e)?'Escaneie o QR code da sua mesa para enviar o pedido.':'Não foi possível enviar. Chame o garçom.');return false}
 }
 function cartSheet(){
  const note=h('textarea',{class:'inp ta',placeholder:'Observação (ex.: sem cebola)',rows:'2','aria-label':'Observação'}),msg=h('p',{class:'mut'}),list=h('div'),tot=h('div',{class:'tot'});
  const o=overlay('Seu pedido');
  const draw=()=>{const l=Object.values(cart);if(!l.length){o.remove();return}
   list.replaceChildren(...l.map(x=>h('div',{class:'ln'},h('div',{class:'g'},x.it.n,x.it.s?h('small',null,x.it.s):null),h('span',{class:'cc2'},h('button',{class:'qb',onclick:()=>{setQ(x.it,x.q-1);draw()}},'−'),h('b',null,x.q),h('button',{class:'qb',onclick:()=>{setQ(x.it,x.q+1);draw()}},'+')),h('span',null,money((x.it.p||0)*x.q)))));
   tot.textContent='Total: '+money(cartTotal())};
  o.firstChild.classList.add('tall');
  o.firstChild.append(shh('Seu pedido'+(mesa?' · Mesa '+mesa:''),o),list,tot,fld('Observação',note),msg,h('button',{class:'ok2',onclick:async()=>{msg.textContent='Enviando…';if(await sendOrder(note.value.trim(),t=>{msg.textContent=t}))o.remove()}},'Enviar pedido'),h('p',{class:'mut'},'O garçom confirma o pedido e a conta é fechada na mesa.'));
  draw();
 }
 function paintCart(){const n=cartCount();cartEl.replaceChildren(...(n?[h('button',{class:'cartb',onclick:cartSheet},h('span',null,'Ver pedido · '+n+(n>1?' itens':' item')),h('b',null,money(cartTotal())))]:[]))}
 hooks.cart=paintCart;
 function paintOrders(){
  const rec=mine.filter(o=>o.status!=='entregue'&&o.status!=='recusado'||NOW()-(o.doneAt||o.at)<10*60000).sort((a,b)=>b.at-a.at).slice(0,3);
  ordEl.replaceChildren(...rec.map(o=>h('div',{class:'od '+o.status},h('div',{class:'g'},h('b',null,OS[o.status]),h('small',null,o.items.map(x=>x.q+'× '+x.n).join(', '))),o.status==='novo'?h('button',{class:'cancel',onclick:()=>{db.doc('orders/'+o.id).delete().catch(()=>{})}},'Cancelar'):null)));
 }
 function paintHead(){
  const open=isOpen();
  head.replaceChildren(h('div',{class:'card0'},
   h('button',{class:'ab','aria-label':'Sobre a lanchonete',onclick:aboutSheet},h('img',{class:'lg0',src:IMG.logo,alt:''}),h('b',null,'Clay lanches'),h('span',{class:'chev','aria-hidden':'true'},'›')),
   h('div',{class:'pills'},h('span',{class:'p0'},'Bar & Restaurante'),h('button',{class:'p0 b '+(open?'on':'off'),onclick:aboutSheet},open?'Aberta':'Fechada'),h('button',{class:'p0 b mesa',onclick:()=>mesaSheet(mesa)},mesa?'Mesa '+mesa+' · trocar':'Escolher mesa'))));
 }
 function paintMenu(){
  const M=menu().filter(c=>c.i.length);
  chips.replaceChildren(...M.map(c=>h('button',{class:'chip','data-k':c.k,onclick:()=>byId('c-'+c.k).scrollIntoView({behavior:'smooth'})},c.t)));
  mainEl.replaceChildren(h('div',{class:'wrap'},M.map(c=>h('section',{id:'c-'+c.k},h('h2',null,c.t,h('i',null,c.i.length+' itens')),h('p',{class:'sub'},c.s),h('div',{class:'grid'},c.i.map(item))))));
  if(io)io.disconnect();
  io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)document.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c.dataset.k===e.target.id.slice(2)))}),{rootMargin:'-35% 0px -60% 0px'});
  M.forEach(c=>{const e=byId('c-'+c.k);if(e)io.observe(e)});
 }
 function paint(){
  const open=isOpen();
  ['garcom','conta'].forEach(t=>{
   const c=SC[t],ac=c&&c.status==='aceito',cf=T[t],closed=!c&&!open;
   const ic=h('span',{class:'ic'});ic.innerHTML=ICON[t];
   const btn=h('button',{class:'btn '+t+(c?(ac?' ok':' wait'):''),onclick:()=>pedir(t)},ic,h('span',{class:'lb'},h('b',null,ac?cf.ok:cf.ti),c?h('small',null,...tm(ac?'Aceito há ':'Aguardando há ',ac?(c.acceptedAt||c.at):c.at)):closed?h('small',null,'Lanchonete fechada'):null));
   if(c||closed)btn.disabled=true;
   cells[t].replaceChildren(btn,...(c&&!ac?[h('button',{class:'cancel',onclick:()=>{db.doc(id(t)).delete().catch(()=>{})}},'Cancelar chamado')]:[]));
  });
  const any=x=>['garcom','conta'].some(t=>SC[t]&&SC[t].status===x);
  st.textContent=any('aceito')?'Um garçom aceitou e está a caminho da mesa '+mesa+'.':any('aguardando')?'Chamado enviado. Já avisamos a equipe, é só aguardar.':'';
 }
 hooks.shared=()=>{paintHead();paintMenu();paint()};
 root.append(head,h('nav',{class:'nav','aria-label':'Categorias'},chips),mainEl,h('div',{class:'bar'},h('div',{class:'in'},ordEl,cartEl,st,h('div',{class:'row'},cells.garcom,cells.conta))));
 paintHead();paintMenu();paint();paintCart();
 unsubs.push(()=>{if(io)io.disconnect()});
 if(db&&mesa){
  ['garcom','conta'].forEach(t=>unsubs.push(db.doc(id(t)).onSnapshot(sn=>{SC[t]=sn.exists?sn.data():null;paint()},()=>{})));
  unsubs.push(since('orders','at',NOW()-12*36e5).onSnapshot(s=>{mine=s.docs.map(d=>Object.assign({id:d.id},d.data())).filter(o=>o.mesa===mesa);paintOrders()},()=>{}));
 }
}

/* ---------- painel da equipe ---------- */
const box=(...k)=>h('div',{class:'pn'},h('div',{class:'wrap'},h('div',{class:'box lg'},...k)));
async function checkAuth(){const s=await db.auth.get();if(!s){auth='out';me=null}else{me=await db.auth.profile();auth=me?'in':'noprofile'}render()}
function logout(){db.auth.signOut().then(()=>{auth='out';me=null;staffUnsubs.forEach(u=>u());staffUnsubs=[];subbed=false;seenC=null;seenO=null;calls=[];tables={};orders=[];closeTV();tab='atend';render()})}
function loginView(){
 const us=h('input',{class:'inp',placeholder:'Usuário','aria-label':'Usuário',autocapitalize:'none',autocomplete:'username'}),pw=h('input',{class:'inp',type:'password',placeholder:'Senha','aria-label':'Senha',autocomplete:'current-password'}),msg=h('p',{class:'mut'});
 const go=async()=>{msg.textContent='Entrando…';try{await db.auth.signIn(us.value.trim(),pw.value);auth='unknown';render()}catch(e){msg.textContent='Usuário ou senha incorretos.'}};
 pw.addEventListener('keydown',e=>{if(e.key==='Enter')go()});
 return box(h('h2',null,'Entrar na equipe'),h('div',{class:'fld'},us,pw),h('button',{class:'ok2',onclick:go},'Entrar'),msg);
}
function equipe(){
 if(!db){root.append(box(h('p',{class:'mut'},'Sem conexão com o banco. Confira a configuração (veja o README).')));return}
 if(!db.auth){me={username:'equipe',name:'Equipe',role:'owner',legacy:true};auth='in'}
 if(auth==='unknown'){auth='checking';root.append(box(h('p',{class:'mut'},'Carregando…')));checkAuth();return}
 if(auth==='checking'){root.append(box(h('p',{class:'mut'},'Carregando…')));return}
 if(auth==='out'){root.append(loginView());return}
 if(auth==='noprofile'){root.append(box(h('p',{class:'mut'},'Seu login existe, mas ainda não tem cargo. Peça ao dono.'),h('button',{class:'ok2',onclick:logout},'Sair')));return}
 panel();
}
const TABS={atend:'Atendimento',cozinha:'Cozinha',hoje:'Hoje',menu:'Cardápio',rel:'Relatórios',equipe:'Equipe',loja:'Loja',qr:'QR das mesas'},ROLE={owner:'dono',waiter:'garçom',kitchen:'cozinha'};
function allowedTabs(){let a=me.role==='owner'?Object.keys(TABS):me.role==='kitchen'?['cozinha']:['atend','cozinha'];if(me.legacy)a=a.filter(k=>k!=='equipe'&&k!=='qr');return a}
const kitItems=o=>(o.items||[]).filter(x=>catKitchen(x.k));
const kitTickets=()=>orders.filter(o=>o.status==='confirmado'&&kitItems(o).length);
const frontCount=()=>calls.filter(x=>x.status!=='aceito').length+orders.filter(o=>o.status==='novo'||o.status==='pronto').length;
function setBadge(k,n){const b=byId('b-'+k);if(!b)return;b.textContent=n>9?'9+':n;b.classList.toggle('on',n>0)}
function updateBadges(){setBadge('atend',frontCount());setBadge('cozinha',kitTickets().length)}
function waitingTitle(){const n=me&&me.role==='kitchen'?kitTickets().length:calls.filter(x=>x.status!=='aceito').length+orders.filter(o=>o.status==='novo').length;document.title=(n?'('+n+') ':'')+'Clay Lanches'}
function panel(){
 closeTV();
 const allowed=allowedTabs();if(!allowed.includes(tab))tab=allowed[0];
 const prim=me.role==='owner'?allowed.filter(k=>['atend','cozinha','hoje'].includes(k)):allowed,rest=allowed.filter(k=>!prim.includes(k));
 const nb=k=>h('button',{class:'bn'+(tab===k?' on':''),onclick:()=>{tab=k;render()}},TABS[k],h('i',{class:'bd',id:'b-'+k}));
 root.append(h('div',{class:'app'},
  h('header',{class:'tbar'},h('b',null,TABS[tab]),h('span',{class:'pill2 '+(isOpen()?'on':'off'),id:'tp'},isOpen()?'Aberta':'Fechada'),h('button',{class:'who','aria-label':'Mais opções',onclick:()=>moreSheet(rest)},(me.name||me.username)+' · '+ROLE[me.role]+' ▾')),
  h('div',{class:'tabc',id:'tabc'}),
  h('nav',{class:'bnav','aria-label':'Seções'},prim.map(nb),h('button',{class:'bn'+(rest.includes(tab)?' on':''),onclick:()=>moreSheet(rest)},'Mais'))));
 awake(true);listen();
 ({atend:tAtend,cozinha:tCozinha,hoje:tHoje,menu:tMenu,rel:tRel,equipe:tEquipe,loja:tLoja,qr:tQr})[tab]();
 const prev=hooks.shared;
 hooks.shared=()=>{const p=byId('tp');if(p){p.className='pill2 '+(isOpen()?'on':'off');p.textContent=isOpen()?'Aberta':'Fechada'}if(prev)prev()};
 updateBadges();
}
function moreSheet(rest){
 const o=overlay('Mais opções');
 const snd=h('button',{class:'ml2'},soundOn?'Som: ligado':'Som: desligado');
 snd.addEventListener('click',()=>{soundOn=!soundOn;try{localStorage.setItem('clay-sound',soundOn?'on':'off')}catch(e){}unlockAudio();snd.textContent=soundOn?'Som: ligado':'Som: desligado';if(soundOn)beep()});
 o.firstChild.append(shh('Mais opções',o),...rest.map(k=>h('button',{class:'ml2',onclick:()=>{o.remove();tab=k;render()}},TABS[k])),snd,
  standalone()?null:h('button',{class:'ml2',onclick:()=>{o.remove();installApp()}},'Instalar app'),
  db.auth?h('button',{class:'ml2',onclick:()=>{o.remove();passSheet()}},'Trocar minha senha'):null,
  db.auth?h('button',{class:'ml2 red',onclick:()=>{o.remove();logout()}},'Sair'):null);
}
function passSheet(){
 const a=h('input',{class:'inp',type:'password',placeholder:'Mínimo 6 caracteres','aria-label':'Nova senha',autocomplete:'new-password'}),b=h('input',{class:'inp',type:'password',placeholder:'Repita a nova senha','aria-label':'Repita a senha',autocomplete:'new-password'}),msg=h('p',{class:'mut'});
 const o=overlay('Trocar senha');
 o.firstChild.append(shh('Trocar minha senha',o),fld('Nova senha',a),fld('Repetir a senha',b),h('button',{class:'ok2',onclick:async()=>{
  if(a.value.length<6){msg.textContent='A senha precisa ter pelo menos 6 caracteres.';return}
  if(a.value!==b.value){msg.textContent='As senhas não conferem.';return}
  msg.textContent='Salvando…';try{await db.auth.setPassword(a.value);msg.textContent='Senha alterada.';setTimeout(()=>o.remove(),900)}catch(e){msg.textContent=e.message}}},'Salvar senha'),msg);
}

/* --- dados ao vivo e alertas --- */
function listen(){
 if(subbed)return;subbed=true;
 const err=()=>{const c=byId('calls');if(c)c.replaceChildren(h('p',{class:'mut'},'Sem acesso aos dados. Verifique o login e as permissões do banco.'))};
 staffUnsubs.push(db.collection('calls').orderBy('at').onSnapshot(s=>{
  const next=s.docs.map(d=>Object.assign({id:d.id},d.data()));
  if(seenC&&me.role!=='kitchen'&&next.some(x=>x.status!=='aceito'&&!seenC[x.id]))alertNew();
  seenC={};next.forEach(x=>{seenC[x.id]=1});
  calls=next;rCalls();rMesas();waitingTitle();updateBadges();
 },err));
 staffUnsubs.push(db.collection('tables').onSnapshot(s=>{tables={};s.docs.forEach(d=>{tables[d.id]=d.data()});rMesas();rDet()},err));
 staffUnsubs.push(since('orders','at',NOW()-24*36e5).onSnapshot(s=>{
  const next=s.docs.map(d=>Object.assign({id:d.id},d.data())),k=me.role==='kitchen';
  if(seenO&&next.some(o=>!seenO[o.id+':'+o.status]&&(k?(o.status==='confirmado'&&kitItems(o).length):(o.status==='novo'||o.status==='pronto'))))alertNew();
  seenO={};next.forEach(o=>{seenO[o.id+':'+o.status]=1});
  orders=next;rOrders();rKitchen();rCalls();rMesas();waitingTitle();updateBadges();
 },err));
 const rp=setInterval(()=>{if(route().v!=='equipe'||!me)return;if(me.role==='kitchen'?kitTickets().length:(calls.some(x=>x.status!=='aceito')||orders.some(o=>o.status==='novo')))alertNew()},25000);
 staffUnsubs.push(()=>clearInterval(rp));
}

/* --- atendimento: pedidos, chamados e mesas --- */
const lines=n=>(tables['mesa-'+n]&&tables['mesa-'+n].items)||[];
const total=l=>l.reduce((a,x)=>a+(x.p||0)*x.q,0);
const lkey=x=>x.l||x.id+'|'+(x.by||'');
function save(n,l){return db.doc('tables/mesa-'+n).set({items:l,at:NOW()}).catch(fail)}
function tAtend(){
 byId('tabc').append(h('div',{id:'ordw'}),h('div',{id:'calls'}),h('div',{class:'sec'},h('h2',null,'Mesas'),h('div',{id:'mesas',class:'mesas'})));
 rOrders();rCalls();rMesas();
 hooks.shared=()=>{rMesas();if(tv){el.all=allc();rRes()}};
}
async function confirmOrder(o){
 const n=o.mesa,nl=lines(n).map(x=>Object.assign({},x));
 o.items.forEach(it=>nl.push({l:sid(),id:it.id,n:it.n,p:it.p,c:it.c,k:it.k,q:it.q,by:me.username,sent:true}));
 try{
  await db.doc('tables/mesa-'+n).set({items:nl,at:NOW()});
  o.items.forEach(it=>stock(it.id,-it.q));
  await db.doc('orders/'+o.id).update({status:kitItems(o).length?'confirmado':'pronto',by:me.username});
 }catch(e){fail(e)}
}
function rOrders(){
 const w=byId('ordw');if(!w)return;
 const nov=orders.filter(o=>o.status==='novo').sort((a,b)=>a.at-b.at),pr=orders.filter(o=>o.status==='pronto').sort((a,b)=>a.at-b.at);
 const ul=o=>h('ul',{class:'ol'},o.items.map(x=>h('li',null,x.q+'× '+x.n)));
 w.replaceChildren(
  ...(nov.length?[h('div',{class:'sec'},h('h2',null,'Pedidos dos clientes ('+nov.length+')'),...nov.map(o=>h('div',{class:'call new'},
   h('div',{class:'ct'},h('b',null,'Mesa '+o.mesa),h('span',{class:'tg c'},'Pedido')),
   h('div',{class:'tm'},...tm('Enviado há ',o.at)),ul(o),o.note?h('p',{class:'nt'},'Obs.: '+o.note):null,
   h('div',{class:'two'},h('button',{class:'ok2',onclick:()=>confirmOrder(o)},'Confirmar'),h('button',{class:'ok2 fin',onclick:()=>{db.doc('orders/'+o.id).update({status:'recusado',by:me.username}).catch(fail)}},'Recusar')))))]:[]),
  ...(pr.length?[h('div',{class:'sec'},h('h2',null,'Prontos para entregar ('+pr.length+')'),...pr.map(o=>h('div',{class:'call okc'},
   h('div',{class:'ct'},h('b',null,'Mesa '+o.mesa),h('span',{class:'tg o'},'Pronto')),ul(o),
   h('button',{class:'ok2',onclick:()=>{db.doc('orders/'+o.id).update({status:'entregue',doneAt:NOW()}).catch(fail)}},'Entregue na mesa'))))]:[]));
}
function rCalls(){
 const c=byId('calls');if(!c)return;
 const l=calls.slice().sort((a,b)=>((a.status==='aceito')-(b.status==='aceito'))||a.at-b.at);
 if(!l.length){c.replaceChildren(...(orders.some(o=>o.status==='novo'||o.status==='pronto')?[]:[h('div',{class:'sec empty'},h('b',null,'Nenhum chamado agora'),h('small',null,'Quando um cliente chamar ou pedir, aparece aqui com som.'))]));return}
 c.replaceChildren(h('div',{class:'sec'},h('h2',null,'Chamados ('+l.length+')'),...l.map(x=>{const ac=x.status==='aceito';
  return h('div',{class:'call '+(ac?'okc':'new')},
   h('div',{class:'ct'},h('b',null,'Mesa '+x.mesa),h('span',{class:'tg'+(x.tipo==='conta'?' c':'')},x.tipo==='conta'?'Conta':'Garçom'),ac?h('span',{class:'tg o'},'Aceito'):null),
   h('div',{class:'tm'},...tm('Chamado há ',x.at),ac?h('span',null,' · aceito há ',h('span',{'data-t':x.acceptedAt||x.at},ft(x.acceptedAt||x.at))):null),
   ac?h('button',{class:'ok2 fin',onclick:()=>{db.doc('calls/'+x.id).delete().catch(()=>{})}},'Concluir atendimento'):h('button',{class:'ok2',onclick:()=>{db.doc('calls/'+x.id).update({status:'aceito',acceptedAt:NOW()}).catch(()=>{})}},'Aceitar chamado'))})));
}
function rMesas(){
 const c=byId('mesas');if(!c)return;
 c.replaceChildren(...Array.from({length:nTables()},(_,i)=>{const n=i+1,l=lines(n),cs=calls.filter(x=>x.mesa===n),no=orders.some(o=>o.mesa===n&&o.status==='novo');
  return h('button',{class:'mt'+(l.length?' has':'')+(cs.length||no?' cl':'')+(sel===n?' on':''),onclick:()=>openTable(n)},
   h('b',null,'Mesa '+n),h('span',null,l.length?money(total(l)):'livre'),...cs.map(x=>h('em',null,(x.tipo==='conta'?'Conta':'Garçom')+(x.status==='aceito'?' · a caminho':'!'))),no?h('em',null,'Pedido!'):null)}));
}

/* --- mesa aberta (tela cheia) --- */
const allc=()=>menu().flatMap(c=>c.i.map(x=>Object.assign({catk:c.k,hay:norm(x.n+' '+x.s+' '+c.t)},x)));
let tv=null,qty=1,cat='',qs='',el={};
function closeTV(){if(tv){tv.remove();tv=null}sel=null;rMesas()}
function addItem(it,k){
 if(it.st!=null&&it.st<k){alert('Estoque insuficiente: restam '+it.st+'.');return}
 const n=sel,by=me.username,food=catKitchen(it.catk),nl=lines(n).map(x=>Object.assign({},x));
 const e=nl.find(x=>x.id===it.id&&x.by===by&&(food?x.sent===false:!catKitchen(x.k)));
 if(e)e.q+=k;else nl.push({l:sid(),id:it.id,n:it.n+(it.s?' ('+it.s+')':''),p:it.p,c:it.c,k:it.catk,q:k,by:by,sent:!food});
 stock(it.id,-k);save(n,nl);
}
function chg(key,d){
 const nl=lines(sel).map(x=>Object.assign({},x)),x=nl.find(y=>lkey(y)===key);if(!x)return;
 if(d>0){const it=el.all.find(a=>a.id===x.id);if(it&&it.st!=null&&it.st<d){alert('Estoque insuficiente.');return}}
 x.q+=d;stock(x.id,-d);save(sel,nl.filter(y=>y.q>0));
}
function pickItem(it){if(!it||!it.a)return;addItem(it,qty);qty=1;el.q.textContent='1';qs='';el.inp.value='';rRes();el.inp.focus()}
function rRes(){
 const q=norm(qs).split(/\s+/).filter(Boolean),r=el.all.filter(x=>(!cat||x.catk===cat)&&q.every(w=>x.hay.includes(w))).slice(0,40);
 el.first=r.find(x=>x.a);
 el.res.replaceChildren(...(r.length?r.map(x=>{const src=imgSrc(x),b=h('button',{class:'rs'+(x.a?'':' un'),onclick:()=>pickItem(x)},src?h('img',{src:src,alt:''}):h('span',{class:'ph'}),h('span',{class:'t'},x.n,h('small',null,[x.s,x.a?(x.st!=null?'restam '+x.st:''):'Indisponível'].filter(Boolean).join(' · '))),h('span',{class:'pr'},money(x.p)),h('span',{class:'pl','aria-hidden':'true'},'+'));if(!x.a)b.disabled=true;return b}):[h('p',{class:'mut'},'Nada encontrado.')]));
}
function setCat(v){cat=v;[...el.chips.children].forEach(b=>b.classList.toggle('on',b.dataset.k===v));rRes()}
async function closeTable(n){
 const l=lines(n);
 if(l.length&&db.auth){
  const tot=total(l),cost=l.reduce((a,x)=>a+(x.c||0)*x.q,0);
  try{await db.doc('sales/'+uid()).set({at:NOW(),mesa:n,total:tot,cost:cost,items:l,closed_by:me.username})}catch(e){fail(e);return}
 }
 return db.doc('tables/mesa-'+n).delete().catch(fail);
}
async function sendKitchen(n){
 const l=lines(n).map(x=>Object.assign({},x)),un=l.filter(x=>x.sent===false&&catKitchen(x.k));if(!un.length)return;
 try{
  await db.doc('orders/'+uid()).set({mesa:n,at:NOW(),items:un.map(x=>({id:x.id,n:x.n,p:x.p,c:x.c,q:x.q,k:x.k})),note:'',status:'confirmado',src:'garcom',by:me.username});
  un.forEach(x=>{x.sent=true});await db.doc('tables/mesa-'+n).set({items:l,at:NOW()});
 }catch(e){fail(e)}
}
function openTable(n){
 if(tv){tv.remove();tv=null}
 sel=n;qs='';cat='';qty=1;
 const inp=h('input',{type:'search',class:'srch',placeholder:'Buscar item (ex.: brahma, pitu, suco)','aria-label':'Buscar item',oninput:e=>{qs=e.target.value;rRes()},onkeydown:e=>{if(e.key==='Enter'&&el.first)pickItem(el.first)}});
 el={inp:inp,all:allc(),q:h('b',null,'1'),res:h('div',{class:'res'}),ln:h('div'),th:h('span',{class:'tvt'}),
  chips:h('div',{class:'cc'},h('button',{class:'cp on','data-k':'',onclick:()=>setCat('')},'Todos'),...menu().map(c=>h('button',{class:'cp','data-k':c.k,onclick:()=>setCat(c.k)},c.t))),
  kit:h('button',{class:'ok2 kit',onclick:()=>sendKitchen(n)},'Enviar à cozinha')};
 const stp=h('div',{class:'stp'},h('button',{class:'ok','aria-label':'Menos',onclick:()=>{qty=Math.max(1,qty-1);el.q.textContent=qty}},'−'),el.q,h('button',{class:'ok','aria-label':'Mais',onclick:()=>{qty++;el.q.textContent=qty}},'+'));
 let armed=false;
 const fim=h('button',{class:'ok2 fin',onclick:()=>{if(!armed){armed=true;fim.textContent='Confirmar: '+money(total(lines(n)));setTimeout(()=>{armed=false;fim.textContent='Fechar conta'},4000)}else{closeTable(n).then(()=>closeTV())}}},'Fechar conta');
 tv=h('div',{class:'tv',role:'dialog','aria-modal':'true','aria-label':'Mesa '+n},
  h('div',{class:'tvh'},h('button',{class:'x','aria-label':'Voltar',onclick:closeTV},'←'),h('b',null,'Mesa '+n),el.th),
  h('div',{class:'tvb'},h('div',{class:'ar'},inp,stp),el.chips,el.res,h('h3',{class:'lh'},'Pedido da mesa'),el.ln),
  h('div',{class:'tvf'},el.kit,fim));
 document.body.append(tv);rRes();rDet();rMesas();
}
function rDet(){
 if(!tv||sel==null)return;
 const l=lines(sel);
 el.ln.replaceChildren(...(l.length?l.map(x=>h('div',{class:'ln'},h('div',{class:'g'},x.q+'× '+x.n,x.by?h('small',null,'lançado por '+x.by+(x.sent===false&&catKitchen(x.k)?' · falta enviar à cozinha':'')):null),h('span',null,money((x.p||0)*x.q)),h('button',{class:'ok','aria-label':'Remover um '+x.n,onclick:()=>chg(lkey(x),-1)},'−'),h('button',{class:'ok','aria-label':'Adicionar mais um '+x.n,onclick:()=>chg(lkey(x),1)},'+'))):[h('p',{class:'mut'},'Nenhum pedido lançado.')]));
 el.th.textContent=money(total(l));
 const un=l.filter(x=>x.sent===false&&catKitchen(x.k)).length;el.kit.style.display=un?'':'none';el.kit.textContent='Enviar à cozinha ('+un+')';
}

/* --- cozinha --- */
function tCozinha(){byId('tabc').append(h('div',{id:'kit'}));rKitchen()}
function rKitchen(){
 const k=byId('kit');if(!k)return;
 const t=kitTickets().sort((a,b)=>a.at-b.at);
 k.replaceChildren(h('div',{class:'sec'},h('h2',null,'Em preparo ('+t.length+')'),...(t.length?t.map(o=>h('div',{class:'call new'},
  h('div',{class:'ct'},h('b',null,'Mesa '+o.mesa),h('span',{class:'tg c'},o.src==='garcom'?'Garçom':'Cliente')),
  h('div',{class:'tm'},...tm('Pedido há ',o.at)),
  h('ul',{class:'ol big'},kitItems(o).map(x=>h('li',null,h('b',null,x.q+'×'),' '+x.n))),
  o.note?h('p',{class:'nt'},'Obs.: '+o.note):null,
  h('button',{class:'ok2',onclick:()=>{db.doc('orders/'+o.id).update({status:'pronto',doneAt:NOW()}).catch(fail)}},'Pronto'))):[h('p',{class:'mut'},'Nenhum pedido na cozinha agora.')])));
}

/* --- dono: resumo do dia --- */
function summarize(rows){let tot=0,profit=0;const by={};rows.forEach(r=>{tot+=+r.total;(r.items||[]).forEach(x=>{const u=x.by||'equipe',v=(x.p||0)*x.q;by[u]=(by[u]||0)+v;if(x.c!=null)profit+=((x.p||0)-x.c)*x.q})});const rank=Object.keys(by).map(u=>({u:u,t:by[u]})).sort((a,b)=>b.t-a.t);return{total:tot,profit:profit,orders:rows.length,rank:rank,top:rank[0]||null}}
const stat=(l,v,n)=>h('div',{class:'stat'},h('small',null,l),h('b',null,v),n?h('small',null,n):null);
function rankView(sm,nameOf){return h('div',{class:'rk'},sm.rank.map(r=>h('div',{class:'rkr'},h('span',null,nameOf(r.u)),h('div',{class:'rkb'},h('i',{style:'width:'+Math.max(4,Math.round(r.t/sm.rank[0].t*100))+'%'})),h('b',null,money(r.t)))))}
function loadNames(names,draw){if(db.fn)db.fn('staff-admin',{action:'list'}).then(r=>{(r.staff||[]).forEach(u=>{names[u.username]=u.name||u.username});draw()}).catch(()=>{})}
function tHoje(){
 const out=h('div');byId('tabc').append(out);
 let sales=[],cl={},busy={},names={};
 const rowsOf=k=>sales.filter(r=>dayKey(r.at)===k),nameOf=u=>names[u]||u;
 function lazy(today,ended){
  const keys={};sales.forEach(r=>{keys[dayKey(r.at)]=1});
  Object.keys(keys).forEach(k=>{
   if(!(k<today||ended))return;
   const sm=summarize(rowsOf(k)),c=cl[k];
   if(c&&c.orders===sm.orders&&Math.abs(c.total-sm.total)<.005)return;
   const bk=k+':'+sm.orders;if(busy[bk])return;busy[bk]=1;
   db.doc('closings/'+k).set({data:Object.assign({},sm,{auto:true,at:NOW()})}).catch(()=>{delete busy[bk]});
  });
 }
 function draw(){
  const today=dayKey(NOW()),s=S(),ended=dayEnded(),sm=summarize(rowsOf(today)),top=sm.top;
  lazy(today,ended);
  const btn=h('button',{class:'ok2 fin',onclick:()=>{btn.textContent='Salvando…';db.doc('closings/'+today).set({data:Object.assign({},sm,{auto:false,at:NOW()})}).then(()=>{btn.textContent='Salvo no histórico'}).catch(e=>{btn.textContent='Encerrar dia agora';fail(e)})}},'Encerrar dia agora');
  const hist=Object.keys(cl).sort().reverse().slice(0,30);
  out.replaceChildren(
   h('div',{class:'sec'},h('div',{class:'bh'},h('h2',null,'Hoje · '+fmtDay(today)),h('span',{class:'pill2 '+(ended?'off':'on')},ended?'Dia encerrado':'Em andamento')),
    h('p',{class:'mut'},ended?'A loja fechou às '+hm(s.to)+'. O resumo do dia foi salvo no histórico.':'O dia encerra às '+hm(s.to)+(s.mode==='auto'?' (pelo horário da loja).':'.')),
    h('div',{class:'stats'},stat('Faturamento',money(sm.total)),stat('Lucro estimado',money(sm.profit),'só itens com custo cadastrado'),stat('Contas fechadas',String(sm.orders))),
    top?h('div',{class:'topc'},h('small',null,ended?'Funcionário que mais vendeu no dia':'Liderando as vendas hoje'),h('b',null,nameOf(top.u)),h('span',null,money(top.t))):h('p',{class:'mut'},'Nenhuma conta fechada hoje ainda.'),
    rankView(sm,nameOf),btn),
   h('div',{class:'sec'},h('h2',null,'Dias anteriores'),...(hist.length?hist.map(k=>{const c=cl[k];return h('div',{class:'ln'},h('div',{class:'g'},h('b',null,fmtDay(k)),h('small',null,(c.top?'Mais vendeu: '+nameOf(c.top.u):'Sem vendas')+' · '+c.orders+' contas')),h('span',null,money(c.total)))}):[h('p',{class:'mut'},'O histórico aparece aqui quando um dia for encerrado.')])));
 }
 unsubs.push(since('sales','at',NOW()-15*864e5).onSnapshot(x=>{sales=x.docs.map(d=>Object.assign({id:d.id},d.data()));draw()},()=>{}));
 unsubs.push(db.collection('closings').onSnapshot(x=>{cl={};x.docs.forEach(d=>{const v=d.data().data;if(v)cl[d.id]=v});draw()},()=>{}));
 loadNames(names,draw);hooks.shared=draw;draw();
}

/* --- dono: relatórios por período --- */
const addDays=(k,n)=>{const d=new Date(k+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const num2=n=>(+n).toFixed(2).replace('.',',');
function csvDown(name,rows){
 const txt='\ufeff'+rows.map(r=>r.map(c=>{const s=String(c);return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}).join(';')).join('\r\n');
 const a=h('a',{href:URL.createObjectURL(new Blob([txt],{type:'text/csv;charset=utf-8'})),download:name});document.body.append(a);a.click();a.remove();
}
function tRel(){
 let range='7',from=addDays(dayKey(NOW()),-6),to=dayKey(NOW()),sales=[],names={},cur=null;
 const ctl=h('div',{class:'sec'}),out=h('div');byId('tabc').append(ctl,out);
 const nameOf=u=>names[u]||u;
 function load(){if(cur)cur();cur=since('sales','at',dayStart(from)).onSnapshot(s=>{sales=s.docs.map(d=>Object.assign({id:d.id},d.data()));draw()},()=>{})}
 unsubs.push(()=>{if(cur)cur()});
 function setRange(r){
  range=r;const t=dayKey(NOW());
  if(r==='7'){from=addDays(t,-6);to=t}else if(r==='30'){from=addDays(t,-29);to=t}else if(r==='mes'){from=t.slice(0,8)+'01';to=t}
  else if(r==='mesp'){const y=+t.slice(0,4),m=+t.slice(5,7),py=m===1?y-1:y,pm=m===1?12:m-1;from=py+'-'+String(pm).padStart(2,'0')+'-01';to=addDays(t.slice(0,8)+'01',-1)}
  load();drawCtl();
 }
 function drawCtl(){
  const di=(v,f)=>h('input',{type:'date',class:'inp',value:v,onchange:e=>{if(e.target.value){f(e.target.value);if(from>to)to=from;load();draw()}}});
  ctl.replaceChildren(h('h2',null,'Período'),h('div',{class:'cc wrapc'},[['7','Últimos 7 dias'],['30','Últimos 30 dias'],['mes','Este mês'],['mesp','Mês passado'],['x','Escolher datas']].map(r=>h('button',{class:'cp'+(range===r[0]?' on':''),onclick:()=>r[0]==='x'?(range='x',drawCtl()):setRange(r[0])},r[1]))),
   range==='x'?h('div',{class:'two'},fld('De',di(from,v=>{from=v})),fld('Até',di(to,v=>{to=v}))):h('p',{class:'mut'},fmtDay(from)+' a '+fmtDay(to)));
 }
 function draw(){
  const rows=sales.filter(r=>{const k=dayKey(r.at);return k>=from&&k<=to}),sm=summarize(rows),days={},items={};
  rows.forEach(r=>{const k=dayKey(r.at),d=days[k]||(days[k]={rows:[]});d.rows.push(r);(r.items||[]).forEach(x=>{const e=items[x.id]||(items[x.id]={n:x.n,q:0,v:0});e.q+=x.q;e.v+=(x.p||0)*x.q})});
  const dk=Object.keys(days).sort().reverse(),dsum=dk.map(k=>Object.assign({k:k},summarize(days[k].rows))),il=Object.keys(items).map(k=>items[k]).sort((a,b)=>b.q-a.q);
  const exp1=()=>csvDown('resumo-por-dia.csv',[['Dia','Contas','Faturamento','Lucro estimado','Mais vendeu']].concat(dsum.slice().reverse().map(d=>[fmtDay(d.k),d.orders,num2(d.total),num2(d.profit),d.top?nameOf(d.top.u)+' ('+num2(d.top.t)+')':''])));
  const exp2=()=>csvDown('itens-vendidos.csv',[['Item','Quantidade','Valor']].concat(il.map(x=>[x.n,x.q,num2(x.v)])));
  out.replaceChildren(
   h('div',{class:'sec'},h('h2',null,'Resumo'),h('div',{class:'stats'},stat('Faturamento',money(sm.total)),stat('Lucro estimado',money(sm.profit),'só itens com custo'),stat('Contas fechadas',String(sm.orders)),stat('Ticket médio',sm.orders?money(sm.total/sm.orders):'—'),stat('Dias com venda',String(dk.length))),
    sm.top?h('div',{class:'topc'},h('small',null,'Funcionário que mais vendeu no período'),h('b',null,nameOf(sm.top.u)),h('span',null,money(sm.top.t))):h('p',{class:'mut'},'Nenhuma venda no período.'),rankView(sm,nameOf),
    h('div',{class:'two',style:'margin-top:14px'},h('button',{class:'ok2 fin',onclick:exp1},'Baixar resumo por dia (CSV)'),h('button',{class:'ok2 fin',onclick:exp2},'Baixar itens vendidos (CSV)'))),
   h('div',{class:'sec'},h('h2',null,'Por dia'),...(dsum.length?dsum.map(d=>h('div',{class:'ln'},h('div',{class:'g'},h('b',null,fmtDay(d.k)),h('small',null,d.orders+' contas'+(d.top?' · mais vendeu: '+nameOf(d.top.u):''))),h('span',null,money(d.total)))):[h('p',{class:'mut'},'Sem vendas.')])),
   h('div',{class:'sec'},h('h2',null,'Itens mais vendidos'),...(il.length?il.slice(0,15).map(x=>h('div',{class:'ln'},h('div',{class:'g'},x.q+'× '+x.n),h('span',null,money(x.v)))):[h('p',{class:'mut'},'Sem vendas.')])));
 }
 drawCtl();load();loadNames(names,draw);hooks.shared=draw;
}

/* --- dono: cardápio, categorias e estoque --- */
const toRow=it=>({cat:it.cat,name:it.n,small:it.s||'',price:it.p,cost:it.c,stock:it.st==null?null:it.st,img_url:it.u?it.u:(it.m?null:''),available:it.a,deleted:false});
const saveItem=it=>db.doc('menu_items/'+it.id).set(toRow(it));
function removeItem(it){(BUILT[it.id]?db.doc('menu_items/'+it.id).set(Object.assign(toRow(it),{deleted:true})):db.doc('menu_items/'+it.id).delete()).catch(fail)}
function shrink(file,max){return new Promise((ok,no)=>{const im=new Image(),u=URL.createObjectURL(file);im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):no(new Error('Imagem inválida')),'image/jpeg',0.82)};im.onerror=()=>no(new Error('Imagem inválida'));im.src=u})}
const setStore=p=>{const d=Object.assign({},S(),p);return db.doc('settings/store').set({data:d}).then(()=>{store=d})};
function itemSheet(it){
 const isNew=!it,cur=it?Object.assign({},it):{id:'c-'+Date.now().toString(36)+sid(),cat:menu()[0].k,n:'',s:'',p:null,c:null,st:null,u:'',m:'',a:true};
 let file=null,rmImg=false;
 const prev=h('img',{class:'pv',alt:''}),setPrev=()=>{const src=rmImg?'':(file?URL.createObjectURL(file):imgSrc(cur));if(src)prev.src=src;else prev.removeAttribute('src');prev.style.display=src?'block':'none'};
 const mk=(v,l)=>h('input',{class:'inp',inputmode:'decimal',placeholder:'0,00',value:v==null?'':String(v).replace('.',','),'aria-label':l});
 const n=h('input',{class:'inp',value:cur.n,'aria-label':'Nome'}),sm=h('input',{class:'inp',value:cur.s,'aria-label':'Detalhe'}),p=mk(cur.p,'Preço'),c=mk(cur.c,'Custo'),stk=h('input',{class:'inp',inputmode:'numeric',placeholder:'sem controle',value:cur.st==null?'':String(cur.st),'aria-label':'Estoque'});
 const fi=h('input',{type:'file',accept:'image/*',onchange:e=>{file=e.target.files[0]||null;rmImg=false;setPrev()}});
 const catRow=h('div',{class:'cc wrapc'}),drawCat=()=>catRow.replaceChildren(...menu().map(k=>h('button',{class:'cp'+(cur.cat===k.k?' on':''),onclick:()=>{cur.cat=k.k;drawCat()}},k.t)));
 const av=h('button',{class:'sw'+(cur.a?' on':''),onclick:()=>{cur.a=!cur.a;av.classList.toggle('on',cur.a);av.textContent=cur.a?'Disponível':'Indisponível'}},cur.a?'Disponível':'Indisponível');
 const msg=h('p',{class:'mut'}),o=overlay(isNew?'Novo item':'Editar item');o.firstChild.classList.add('tall');
 async function go(){
  const name=n.value.trim();if(!name){msg.textContent='Informe o nome.';return}
  const nv=v=>{v=v.trim().replace(',','.');return v===''?null:parseFloat(v)},pv=nv(p.value),cv=nv(c.value),sv=nv(stk.value);
  if([pv,cv,sv].some(x=>x!=null&&(isNaN(x)||x<0))){msg.textContent='Preço, custo ou estoque inválido.';return}
  msg.textContent='Salvando…';
  try{
   const item=Object.assign({},cur,{n:name,s:sm.value.trim(),p:pv,c:cv,st:sv==null?null:Math.floor(sv)});
   if(item.st===0)item.a=false;
   if(rmImg){item.u='';item.m=''}
   if(file){item.u=await db.upload(await shrink(file,640),'items/'+item.id+'-'+Date.now()+'.jpg')}
   await saveItem(item);o.remove();
  }catch(e){msg.textContent='Não foi possível salvar: '+(e&&e.message||e)}
 }
 o.firstChild.append(shh(isNew?'Novo item':'Editar item',o),fld('Categoria',catRow),fld('Nome',n),fld('Detalhe (opcional)',sm),h('div',{class:'two'},fld('Preço (R$)',p),fld('Custo (R$, opcional)',c)),fld('Estoque (opcional)',stk),
  db.upload?fld('Foto',h('div',null,prev,fi,h('button',{class:'ok',onclick:()=>{file=null;fi.value='';rmImg=true;setPrev()}},'Remover foto'))):null,
  fld('Disponibilidade',av),msg,h('button',{class:'ok2',onclick:go},'Salvar'));
 drawCat();setPrev();n.focus();
}
function catSheet(){
 const o=overlay('Categorias'),list=h('div'),msg=h('p',{class:'mut'});o.firstChild.classList.add('tall');
 const count=k=>(menu().find(c=>c.k===k)||{i:[]}).i.length;
 function draw(){
  const co=S().cats||{};
  list.replaceChildren(...cats().map(c=>{
   const t=h('input',{class:'inp',value:c.t,'aria-label':'Nome da categoria'}),s=h('input',{class:'inp',value:c.s,placeholder:'Descrição curta','aria-label':'Descrição'});
   let kit=catKitchen(c.k);const kb=h('button',{class:'sw'+(kit?' on':'')},kit?'Vai para a cozinha':'Não vai para a cozinha');
   kb.addEventListener('click',()=>{kit=!kit;kb.classList.toggle('on',kit);kb.textContent=kit?'Vai para a cozinha':'Não vai para a cozinha'});
   return h('div',{class:'cr'},t,s,kb,h('div',{class:'ac'},
    h('button',{class:'ok2 sm',onclick:()=>setStore({cats:Object.assign({},co,{[c.k]:{t:t.value.trim()||c.t,s:s.value.trim(),kitchen:kit}})}).then(()=>{msg.textContent='Salvo.';draw()}).catch(fail)},'Salvar'),
    isBuiltCat(c.k)?null:h('button',{class:'ok',onclick:()=>{if(count(c.k)){msg.textContent='Mova ou remova os itens dessa categoria antes de excluir.';return}const nc=Object.assign({},co);delete nc[c.k];setStore({cats:nc}).then(draw).catch(fail)}},'Excluir')));
  }));
 }
 const nt=h('input',{class:'inp',placeholder:'Nome da nova categoria (ex.: Porções)','aria-label':'Nova categoria'}),ns=h('input',{class:'inp',placeholder:'Descrição curta (opcional)','aria-label':'Descrição da nova categoria'});
 o.firstChild.append(shh('Categorias',o),list,h('h3',{class:'lh'},'Nova categoria'),nt,h('div',{style:'height:8px'}),ns,h('button',{class:'ok2',style:'margin-top:10px',onclick:()=>{const t=nt.value.trim();if(!t){msg.textContent='Informe o nome.';return}const co=S().cats||{};setStore({cats:Object.assign({},co,{['x'+Date.now().toString(36)]:{t:t,s:ns.value.trim(),kitchen:false}})}).then(()=>{nt.value='';ns.value='';msg.textContent='Categoria criada.';draw()}).catch(fail)}},'Criar categoria'),msg);
 draw();
}
function tMenu(){
 let cat='';const list=h('div'),chips=h('div',{class:'cc'});
 function drawChips(){chips.replaceChildren(h('button',{class:'cp'+(cat?'':' on'),onclick:()=>{cat='';drawChips();drawList()}},'Todos'),...menu().map(c=>h('button',{class:'cp'+(cat===c.k?' on':''),onclick:()=>{cat=c.k;drawChips();drawList()}},c.t)))}
 function row(it){
  const src=imgSrc(it);let armed=false;
  const rm=h('button',{class:'ok',onclick:()=>{if(!armed){armed=true;rm.textContent='Confirmar remoção';setTimeout(()=>{armed=false;rm.textContent='Remover'},3000)}else removeItem(it)}},'Remover');
  return h('div',{class:'mr'+(it.a?'':' un')},src?h('img',{src:src,alt:''}):h('span',{class:'ph2'}),h('div',{class:'g'},h('b',null,it.n),h('small',null,[it.ct,it.s].filter(Boolean).join(' · ')+' · '+money(it.p)+(it.c!=null?' · custo '+money(it.c):'')+(it.st!=null?' · estoque '+it.st:''))),
   h('div',{class:'ac'},h('button',{class:'ok'+(it.a?'':' warn'),onclick:()=>{saveItem(Object.assign({},it,{a:!it.a})).catch(fail)}},it.a?'Disponível':'Indisponível'),h('button',{class:'ok',onclick:()=>itemSheet(it)},'Editar'),rm));
 }
 function drawList(){const items=menu().filter(c=>!cat||c.k===cat).flatMap(c=>c.i.map(x=>Object.assign({ct:c.t},x)));list.replaceChildren(...(items.length?items.map(row):[h('p',{class:'mut'},'Nenhum item.')]))}
 byId('tabc').append(h('div',{class:'sec'},h('div',{class:'bh'},h('h2',null,'Cardápio'),h('div',{class:'ac'},h('button',{class:'ok',onclick:catSheet},'Categorias'),h('button',{class:'ok2 sm',onclick:()=>itemSheet(null)},'+ Novo item'))),h('p',{class:'mut'},'Itens indisponíveis aparecem apagados para o cliente. Com estoque preenchido, o item some sozinho quando acaba.'),chips,list));
 drawChips();drawList();hooks.shared=()=>{drawChips();drawList()};
}

/* --- dono: equipe --- */
function tEquipe(){
 const list=h('div'),msg=h('p',{class:'mut'});let role='waiter';
 const us=h('input',{class:'inp',placeholder:'usuário (ex.: maria)','aria-label':'Usuário',autocapitalize:'none',autocomplete:'off'}),pw=h('input',{class:'inp',placeholder:'senha (mínimo 6 caracteres)','aria-label':'Senha',autocomplete:'off'}),nm=h('input',{class:'inp',placeholder:'nome (opcional)','aria-label':'Nome'});
 const rc=h('div',{class:'cc'}),drawRole=()=>rc.replaceChildren(...[['waiter','Garçom'],['kitchen','Cozinha']].map(r=>h('button',{class:'cp'+(role===r[0]?' on':''),onclick:()=>{role=r[0];drawRole()}},r[1])));
 function draw(st){list.replaceChildren(...st.map(u=>{let armed=false;const rm=h('button',{class:'ok',onclick:async()=>{if(!armed){armed=true;rm.textContent='Confirmar exclusão';setTimeout(()=>{armed=false;rm.textContent='Excluir'},3000)}else{try{await db.fn('staff-admin',{action:'remove',user_id:u.user_id});load()}catch(e){msg.textContent=e.message}}}},'Excluir');
  return h('div',{class:'ln'},h('div',{class:'g'},h('b',null,u.name||u.username),h('small',null,'@'+u.username+' · '+(ROLE[u.role]||u.role))),u.role==='owner'?null:rm)}))}
 async function load(){try{draw((await db.fn('staff-admin',{action:'list'})).staff||[])}catch(e){list.replaceChildren(h('p',{class:'mut'},'Não foi possível carregar: '+e.message+' (a função staff-admin foi publicada? veja o README)'))}}
 async function create(){
  const u=us.value.trim().toLowerCase();
  if(!/^[a-z0-9._-]{3,20}$/.test(u)){msg.textContent='Usuário: 3 a 20 letras minúsculas, números, ponto, hífen ou _.';return}
  if(pw.value.length<6){msg.textContent='A senha precisa ter pelo menos 6 caracteres.';return}
  msg.textContent='Criando…';
  try{await db.fn('staff-admin',{action:'create',username:u,password:pw.value,name:nm.value.trim(),role:role});msg.textContent='Login criado: '+u;us.value='';pw.value='';nm.value='';load()}catch(e){msg.textContent=e.message}
 }
 byId('tabc').append(h('div',{class:'sec'},h('h2',null,'Criar login'),fld('Cargo',rc),fld('Usuário',us),fld('Senha',pw),fld('Nome',nm),h('button',{class:'ok2',onclick:create},'Criar login'),msg),h('div',{class:'sec'},h('h2',null,'Logins da equipe'),list));
 drawRole();load();
}

/* --- dono: loja (status, horário e mesas) --- */
function tLoja(){
 const bx=h('div',{class:'sec'}),d=Object.assign({},S()),msg=h('p',{class:'mut'});
 const tin=(v,f)=>h('input',{type:'time',class:'inp',value:v,onchange:e=>f(e.target.value)});
 function draw(){
  const s=S();
  bx.replaceChildren(h('h2',null,'Status da loja'),h('p',{class:'mut'},'Agora: '+(isOpen()?'Aberta':'Fechada')+(s.mode==='auto'?' (automático, pelo horário)':' (manual)')),
   h('div',{class:'cc'},[['auto','Automático'],['open','Aberta'],['closed','Fechada']].map(m=>h('button',{class:'cp'+(s.mode===m[0]?' on':''),onclick:()=>setStore({mode:m[0]}).then(draw).catch(fail)},m[1]))),
   h('h2',{style:'margin-top:22px'},'Horário de funcionamento'),
   h('div',{class:'cc wrapc'},ORD.map(dw=>h('button',{class:'cp'+(d.days.includes(dw)?' on':''),onclick:()=>{d.days=d.days.includes(dw)?d.days.filter(x=>x!==dw):d.days.concat(dw);draw()}},DN[dw].slice(0,3)))),
   h('div',{class:'two'},fld('Abre',tin(d.from,v=>{d.from=v})),fld('Fecha',tin(d.to,v=>{d.to=v}))),
   fld('Número de mesas',h('input',{class:'inp',type:'number',min:'1',max:'99',value:String(d.tables),onchange:e=>{d.tables=Math.max(1,Math.min(99,parseInt(e.target.value)||24))}})),
   h('button',{class:'ok2',onclick:()=>{setStore({days:d.days,from:d.from,to:d.to,tables:d.tables}).then(()=>{msg.textContent='Salvo.'}).catch(fail)}},'Salvar'),msg,
   h('p',{class:'mut'},'No modo automático a loja abre e fecha sozinha no horário. O dia de vendas encerra no horário de fechamento e o resumo vai para a aba Hoje.'));
 }
 byId('tabc').append(bx);draw();hooks.shared=draw;
}

/* --- dono: QR codes das mesas --- */
function tQr(){
 let codes={},base=location.href.split('#')[0];
 const out=h('div'),msg=h('p',{class:'mut'});
 const rnd=()=>{const A='abcdefghjkmnpqrstuvwxyz23456789',b=new Uint8Array(6);crypto.getRandomValues(b);return Array.from(b,x=>A[x%A.length]).join('')};
 const link=n=>base+'#mesa-'+n+(codes[n]?'-'+codes[n]:'');
 function qrSvg(text){const m=qrMatrix(text),k=m.length,q=4;let d='';for(let y=0;y<k;y++)for(let x=0;x<k;x++)if(m[y][x])d+='M'+(x+q)+','+(y+q)+'h1v1h-1z';const e=h('span',{class:'qrs'});e.innerHTML='<svg viewBox="0 0 '+(k+2*q)+' '+(k+2*q)+'" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="100%" height="100%" fill="#fff"/><path d="'+d+'"/></svg>';return e}
 async function gen(){msg.textContent='Gerando códigos…';try{for(let n=1;n<=nTables();n++)await db.doc('mesa_codes/mesa-'+n).set({mesa:n,code:rnd()});msg.textContent='Códigos gerados. Imprima os QR codes novos e troque nas mesas.'}catch(e){msg.textContent='Erro: '+e.message}}
 async function clear(){msg.textContent='Desativando…';try{for(const n of Object.keys(codes))await db.doc('mesa_codes/mesa-'+n).delete();msg.textContent='Códigos desativados. Qualquer link de mesa volta a funcionar.'}catch(e){msg.textContent='Erro: '+e.message}}
 function draw(){
  const on=Object.keys(codes).length>0;
  out.replaceChildren(
   h('div',{class:'sec qrctl'},h('h2',null,'QR codes das mesas'),
    h('p',{class:'mut'},on?'Códigos ativos: só quem escaneia o QR da mesa consegue chamar o garçom e fazer pedido.':'Códigos desativados: qualquer pessoa com o link de uma mesa consegue chamar. Gere os códigos para proteger.'),
    fld('Endereço do site (o que vai dentro do QR)',h('input',{class:'inp',value:base,'aria-label':'Endereço do site',oninput:e=>{base=e.target.value.trim();drawGrid()}})),
    h('div',{class:'two'},h('button',{class:'ok2',onclick:gen},on?'Gerar códigos novos':'Gerar códigos'),h('button',{class:'ok2 fin',onclick:()=>window.print()},'Imprimir QR codes')),
    on?h('button',{class:'ok',style:'margin-top:10px',onclick:clear},'Desativar códigos'):null,msg),
   h('div',{id:'qg',class:'qg'}));
  drawGrid();
 }
 function drawGrid(){const g=byId('qg');if(!g)return;g.replaceChildren(...Array.from({length:nTables()},(_,i)=>{const n=i+1;return h('div',{class:'qc'},qrSvg(link(n)),h('b',null,'Mesa '+n),h('small',null,'Aponte a câmera do celular para ver o cardápio e chamar o garçom'))}))}
 byId('tabc').append(out);
 unsubs.push(db.collection('mesa_codes').onSnapshot(s=>{codes={};s.docs.forEach(d=>{const v=d.data();codes[v.mesa]=v.code});draw()},()=>{}));
 draw();
}

/* ---------- início ---------- */
async function initDb(){
 const c=window.CLAY_CONFIG;
 if(c&&c.url&&c.key&&typeof supa==='function'&&window.supabase)return supa(c);
 if(window.claude&&claude.use)return claude.use('db').catch(()=>null);
 return null;
}
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})});
addEventListener('hashchange',render);
render();
initDb().then(d=>{if(d){db=d;watchShared();render()}}).catch(()=>{});
})();
