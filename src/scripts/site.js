/* super-hiko14.me の動き。部品の動かし方はカイトコと同じ。
   共通(メニュー・明暗・下のカプセル)/一覧(検索・カテゴリ)/日記(日付・写真)/記事(目次)。
   ページにその要素があるときだけ動く */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const still=matchMedia('(prefers-reduced-motion:reduce)'), GL='cubic-bezier(.3,.8,.2,1)';
const make=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstElementChild};
const clone=id=>document.getElementById(id).content.firstElementChild.cloneNode(true);
const bar=$('#bar'), page=$('.page'), main=$('#main');
let heads=[], at=-1, rail=null; /* 見出しと、いま読んでいる番号 */

/* ── 滑るハイライト ── */
function gliding(h){let on=false;
 return b=>{if(!b){on=false;h.at=null;h.style.opacity=0;return}if(h.at===b)return;h.at=b;
  h.style.transition=on&&!still.matches?`transform .32s ${GL},width .32s ${GL},height .32s ${GL},opacity .2s`:'opacity .2s';
  Object.assign(h.style,{transform:`translate(${b.offsetLeft}px,${b.offsetTop}px)`,width:b.offsetWidth+'px',height:b.offsetHeight+'px',opacity:1});on=true}}
for(const box of $$('.box:has(.hl)')){const to=gliding($('.hl',box));
 box.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){const r=e.target.closest('.row');if(r)to(r)}});
 box.addEventListener('pointerleave',()=>to())}

/* ── プルダウン ── */
let pop=null, opener=null;
function shut(){if(!pop)return;const p=pop,up=!!p.closest('.dock');opener.setAttribute('aria-expanded','false');pop=opener=null;p.inert=true;
 if(still.matches){p.remove();return}
 p.animate({opacity:[1,0],clipPath:['inset(0 0 0 0 round 26px)',up?'inset(70% 0 0 40% round 22px)':'inset(0 0 70% 40% round 22px)']},{duration:160,easing:'ease',fill:'forwards'}).onfinish=()=>p.remove()}
function drop(btn,el){const was=opener;shut();if(was===btn)return null;
 pop=el;opener=btn;btn.setAttribute('aria-expanded','true');
 el.prepend(make('<div class="hl"></div>'));const to=gliding(el.firstElementChild);el.to=to;
 el.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const b=e.target.closest('a,button');if(b&&!b.closest('.seg'))to(b)});
 el.addEventListener('pointerleave',()=>to($('.on',el)));
 $$(':scope>:is(a,button)',el).forEach((b,i)=>b.style.setProperty('--i',i));
 (btn.closest('.dock')?btn.parentNode:bar||page).append(el);to($('.on',el));return el}
document.addEventListener('pointerdown',e=>{if(pop&&!pop.contains(e.target)&&!opener.contains(e.target))shut()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pop){const b=opener;shut();b.focus()}});

/* ── その他のメニューと明暗 ── */
const fade=fn=>{if(still.matches||!document.startViewTransition)fn();else document.startViewTransition(fn).ready.catch(()=>{})};
night.addEventListener('change',()=>{if(look.theme==='auto')paintTheme()});
addEventListener('storage',e=>{if(e.key==='me.look'){try{look.theme=JSON.parse(e.newValue).theme}catch{look.theme='auto'}paintTheme()}});
$('#more')?.addEventListener('click',e=>{const p=drop(e.currentTarget,clone('menu'));if(!p)return;
 const s=$('.seg',p),B=$$('button',s),set=()=>B.forEach((b,i)=>{const on=b.dataset.v===look.theme;b.setAttribute('aria-pressed',on);if(on)s.style.setProperty('--i',i)});set();
 s.onclick=x=>{const b=x.target.closest('button');if(!b)return;look.theme=b.dataset.v;try{localStorage.setItem('me.look',JSON.stringify(look))}catch{}set();fade(paintTheme)};});

/* ── ページの移動:押した記事の題名が、そのまま見出しになる ── */
const names=()=>$$('[style*="view-transition-name"]').forEach(e=>e.style.viewTransitionName='');
const titleOf=path=>$$('.row a.head').find(a=>new URL(a.href).pathname===path)?.querySelector('.ti');
addEventListener('pageswap',e=>{if(!e.viewTransition)return;e.viewTransition.ready?.catch(()=>{});const u=e.activation?.entry?.url&&new URL(e.activation.entry.url);names();
 if(u&&main){const t=titleOf(u.pathname);if(t)t.style.viewTransitionName='title'}});
/* 移動した先で受ける側は、描く前に動かす必要があるので layouts/Page.astro に置いてある */
$('#ret')?.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;
 /* 一覧から来たのなら「戻る」にして、読んでいた位置と絞り込みを残す */
 let r;try{r=new URL(document.referrer)}catch{return}if(r.origin===location.origin&&r.pathname==='/blog/'&&history.length>1){e.preventDefault();history.back()}});

/* ── 一覧の検索と絞り込み ── */
function norm(s){let o='',m=[],i=0;for(const c of s){for(const x of c.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,k=>String.fromCharCode(k.charCodeAt(0)-96))){o+=x;for(let j=0;j<x.length;j++)m.push(i)}i+=c.length}m.push(s.length);return{o,m}}
function ink(root,k){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),T=[];while(w.nextNode())T.push(w.currentNode);
 for(const t of T){const s=t.data,{o,m}=norm(s),f=document.createDocumentFragment();let p=0,i=o.indexOf(k);if(i<0)continue;
  while(i>=0){const a=m[i],b=m[i+k.length];const e=document.createElement('mark');e.textContent=s.slice(a,b);f.append(s.slice(p,a),e);p=b;i=o.indexOf(k,i+k.length)}
  f.append(s.slice(p));t.replaceWith(f)}}
const running=new Map();
const measure=()=>new Map($$('[data-f]',main).filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return[e,{y:r.top,h:r.height}]}));
/* 残った項目は元の位置から滑り、増えた項目はふわっと出る */
function mutate(fn){running.forEach(a=>a.cancel());running.clear();const was=still.matches?null:measure();fn();if(!was)return;let i=0;const H=innerHeight;
 for(const e of $$('[data-f]',main)){if(!e.offsetParent)continue;const r=e.getBoundingClientRect(),fr=e.classList.contains('frame');let b=was.get(e),k=null,o={duration:320,easing:GL};
  /* 画面の外から長い距離を滑ってくると目で追えないので、新しく出たものとして扱う */
  if(b&&(b.y>H+80||b.y+b.h<-80))b=null;if(r.top>H+80||r.bottom<-80)continue;
  if(!b){k=fr?{opacity:[0,1]}:{opacity:[0,1],transform:['translateY(8px)','none']};o={duration:fr?200:320,easing:GL,delay:Math.min(i++*24,240),fill:'backwards'}}
  else{const dy=b.y-r.top,dh=r.height-b.h;if(fr){if(Math.abs(dy)>.5||Math.abs(dh)>.5)k={transform:[`translateY(${dy}px)`,'none'],height:[b.h+'px',r.height+'px'],bottom:['auto','auto']}}else if(Math.abs(dy)>.5)k={transform:[`translateY(${dy}px)`,'none']}}
  if(k){const a=e.animate(k,o);running.set(e,a);a.onfinish=()=>{if(running.get(e)===a)running.delete(e)}}}}

const rows=main?$$('.row',main):[], none=$('#none'), clr=$('#clr');
let cat='', q='', bodies=null;
function filter(){const k=norm(q.trim()).o;mutate(()=>{let any=false;
 for(const r of rows){const T=$$('[data-t]',r);
  for(const t of T){t.was??=t.innerHTML;if(t.dirty){t.innerHTML=t.was;t.dirty=false}}
  let ok=!cat||r.dataset.c===cat;
  if(ok&&k){ok=T.some(t=>norm(t.textContent).o.includes(k));
   const x=bodies?.get(r.dataset.u);if(x){const{o,m}=norm(x),i=o.indexOf(k);if(i>=0){ok=true;const a=Math.max(0,m[i]-10),c=$('.cap',r);c.textContent=(a?'…':'')+x.slice(a,a+90);c.dirty=true}}
   if(ok)for(const t of T){ink(t,k);t.dirty=true}}
  r.hidden=!ok;any||=ok}
 for(const s of $$('#main>section'))if(s!==none)s.hidden=!$('.row:not([hidden])',s);
 none.hidden=any;if(clr){clr.hidden=!cat;$('span',clr).textContent=cat}});rail?.()}
function pickCat(c){cat=c;const u=new URL(location.href);c?u.searchParams.set('category',c):u.searchParams.delete('category');history.replaceState(history.state,'',u);filter()}

const nav=$('#nav');
if(nav){const cur=nav.dataset.cur,S=$('.it[data-v=search]',nav),inp=$('input',S),btn=$('button',S);let on=false;
 const search=v=>{if(v===on)return;on=v;slideNav(v?'search':cur);inp.inert=!v;btn.setAttribute('aria-expanded',v);
  if(v){inp.focus({preventScroll:true});if(cur==='blog'&&!bodies)fetch('/blog/search.json').then(r=>r.json()).then(a=>{bodies=new Map(a.map(p=>[p.u,p.x]));if(q)filter()}).catch(()=>{})}
  else{inp.blur();inp.value='';if(q){q='';filter()}}};
 btn.onclick=()=>on?inp.focus():(shut(),search(true));
 inp.oninput=()=>{if(q===inp.value)return;q=inp.value;if(scrollY>main.offsetTop)scrollTo(0,0);filter()};
 inp.onkeydown=e=>{if(e.isComposing)return;if(e.key==='Escape'){search(false);btn.focus()}else if(e.key==='Enter')inp.blur()};
 $(`.it[data-v=${cur}] a`,nav).addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();if(on)search(false);else{if(cat)pickCat('');scrollTo({top:0,behavior:still.matches||scrollY>innerHeight*3?'auto':'smooth'})}});
 /* 横に広がるものがあるので、フォントが届いたら幅を測り直す */
 document.fonts?.ready.then(()=>slideNav(on?'search':cur));addEventListener('resize',()=>slideNav(on?'search':cur));
 addEventListener('pagehide',()=>{try{sessionStorage.setItem('me.tab',cur)}catch{}});
 addEventListener('pageshow',e=>{if(e.persisted){shut();slideNav(on?'search':cur)}});}
clr?.addEventListener('click',()=>pickCat(''));
if($('#cats')){$('#tool').onclick=e=>{const p=drop(e.currentTarget,clone('cats'));if(!p)return;const mark=()=>$$('button',p).forEach(b=>{const on=b.dataset.c===cat;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});mark();p.to($('.on',p));p.onclick=e=>{const b=e.target.closest('button');if(b){shut();pickCat(b.dataset.c)}}};
 const c=new URLSearchParams(location.search).get('category');if(c&&rows.some(r=>r.dataset.c===c)){cat=c;filter();running.forEach(a=>a.finish())}}

/* ── 見出しと、右端の線 ── */
const prose=$('#ed'), R=$('#rail'), L=$('#rl');
const textOf=h=>h.dataset.l||h.textContent.trim();
function glide(y){const far=Math.abs(y)>innerHeight*3;scrollBy({top:y,behavior:far||still.matches?'auto':'smooth'});if(far&&!still.matches)(prose||main).animate({opacity:[.15,1]},{duration:260,easing:'ease'})}
const jump=h=>{if(h)glide(h.getBoundingClientRect().top-(bar?bar.offsetHeight:0)-24)};
if(R){
 const all=prose?$$(':scope>:is(h1,h2,h3,h4)',prose).filter(textOf):$$('.hd[data-l]'), top=Math.min(...all.map(h=>+h.tagName[1]));
 const where=()=>{let c=-1;for(let i=0;i<heads.length&&heads[i].getBoundingClientRect().top<innerHeight*.35;i++)c=i;
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-2&&scrollY>0)c=heads.findLastIndex(h=>h.getBoundingClientRect().top<innerHeight);
  if(c!==at||R.stale){at=c;R.stale=false;[...R.children].forEach((b,i)=>b.classList.toggle('on',i===c))}};
 rail=()=>{heads=all.filter(h=>h.offsetParent);if(heads.length<2)heads=prose?heads:[];
  R.replaceChildren(...heads.map((h,i)=>{const b=make('<button tabindex="-1"><i></i></button>');if(+h.tagName[1]>top)b.className='s';b.firstElementChild.style.animationDelay=Math.min(i,40)*14+'ms';b.onclick=()=>jump(h);return b}));
  R.style.height=Math.min(heads.length*16,innerHeight*.6)+'px';R.stale=true;where()};
 rail();
 /* 指した線とその両隣が伸び、見出しの札がついてくる */
 R.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;let near=null,best=1e9;for(const b of R.children){const r=b.getBoundingClientRect(),d=Math.abs(e.clientY-r.top-r.height/2);if(d<best){best=d;near=b}b.firstElementChild.style.setProperty('--m',(Math.max(0,1-d/44)*.55).toFixed(3))}
  if(near){const r=near.getBoundingClientRect();L.textContent=textOf(heads[[...R.children].indexOf(near)]);L.style.transform=`translateY(${Math.round(r.top+r.height/2-16)}px)`;L.style.opacity=1}});
 R.addEventListener('pointerleave',()=>{L.style.opacity=0;for(const b of R.children)b.firstElementChild.style.setProperty('--m',0)});
 /* 上のバーは、読み進めると隠れ、少し戻すと出る */
 let ly=scrollY, f=0;
 addEventListener('scroll',()=>{f||=requestAnimationFrame(()=>{f=0;where();if(!bar)return;const y=scrollY,d=y-ly;if(Math.abs(d)<6&&y>80)return;ly=y;bar.classList.toggle('away',d>0&&y>80&&!pop)})},{passive:true});
 addEventListener('resize',where)}
if(prose){
 $('#toc')?.addEventListener('click',e=>{const p=drop(e.currentTarget,make('<div class="pop"></div>'));if(!p)return;
  const s=[...R.children];heads.forEach((h,i)=>{const b=make('<button><span></span></button>');$('span',b).textContent=textOf(h);b.classList.toggle('s',s[i].classList.contains('s'));b.classList.toggle('on',i===at);b.style.setProperty('--i',i);b.onclick=()=>{shut();jump(h)};p.append(b)});
  const o=$('.on',p);p.to(o);if(o)p.scrollTop=o.offsetTop-p.clientHeight/2});
 for(const t of $$('table',prose)){const d=make('<div class="tbl"></div>');t.replaceWith(d);d.append(t)}}

/* ── 日記 ── */
const cal=$('#cal');
if(cal){
 const now=new Date(), pad=n=>String(n).padStart(2,'0'), key=`${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`;
 const go=(id,smooth=true)=>{const r=document.getElementById(id);if(!r?.classList.contains('day'))return;$('.day.at')?.classList.remove('at');r.classList.add('at');history.replaceState(history.state,'','#'+id);
  if(smooth)glide(r.getBoundingClientRect().top-innerHeight*.3)};
 $('#tool').onclick=e=>{const p=drop(e.currentTarget,clone('cal'));if(!p)return;$(`[data-d="${key}"]`,p)?.classList.add('now');
  const m=heads[at],t=m&&$(`[data-m="${m.dataset.m}"]`,p);if(t)p.scrollTop=t.offsetTop-6;
  p.onclick=e=>{const a=e.target.closest('a');if(a){e.preventDefault();shut();go(a.hash.slice(1))}}};
 main.addEventListener('click',e=>{const a=e.target.closest('a.d');if(a){e.preventDefault();go(a.hash.slice(1),false)}});
 if(location.hash)go(location.hash.slice(1));addEventListener('hashchange',()=>go(location.hash.slice(1)));

 /* 写真 */
 const V=$('#view'),film=$('.film',V),n=$('span',V),[pv,nx,cl]=$$('.ib',V);let from=[],i=0;
 const paint=()=>{n.textContent=`${i+1} / ${from.length}`;pv.disabled=i===0;nx.disabled=i===from.length-1};
 const move=d=>{const j=Math.max(0,Math.min(from.length-1,i+d));film.scrollTo({left:j*film.clientWidth,behavior:still.matches?'auto':'smooth'})};
 /* 小さい写真と大きい写真を、同じ一枚として動かす */
 const morph=(a,b,fn)=>{if(still.matches||!document.startViewTransition){fn();return}a.style.viewTransitionName='photo';const t=document.startViewTransition(()=>{a.style.viewTransitionName='';fn();const e=b();if(e)e.style.viewTransitionName='photo'});t.ready.catch(()=>{});t.finished.finally(()=>{const e=b();if(e)e.style.viewTransitionName=''})};
 const big=()=>film.children[i]?.firstElementChild;
 const close=()=>{if(!V.open)return;const b=big(),t=from[i];t.scrollIntoView({block:'nearest'});morph(b,()=>$('img',t),()=>{V.close()})};
 V.addEventListener('close',()=>{document.documentElement.style.overflow='';film.replaceChildren();from[i]?.focus({preventScroll:true})});
 V.addEventListener('cancel',e=>{if(e.cancelable){e.preventDefault();close()}});
 main.addEventListener('click',e=>{const b=e.target.closest('.photos button');if(!b)return;from=$$('button',b.parentNode);i=from.indexOf(b);
  film.replaceChildren(...from.map(b=>{const c=make('<div class="cell"><img alt=""></div>'),m=c.firstElementChild,s=$('img',b);m.width=b.dataset.w;m.height=b.dataset.h;m.alt=s.alt;m.style.backgroundImage=`url("${s.currentSrc||s.src}")`;m.src=b.dataset.l;return c}));
  const one=from.length<2;pv.hidden=nx.hidden=n.hidden=one;
  morph($('img',b),big,()=>{document.documentElement.style.overflow='hidden';V.showModal();film.scrollTo({left:i*film.clientWidth,behavior:'instant'});cl.focus({focusVisible:false});paint()})});
 film.addEventListener('scroll',()=>{const j=Math.round(film.scrollLeft/film.clientWidth);if(V.open&&j!==i&&from[j]){i=j;paint()}},{passive:true});
 pv.onclick=()=>move(-1);nx.onclick=()=>move(1);cl.onclick=close;film.addEventListener('click',e=>{if(e.target.tagName!=='IMG')close()});
 V.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}});
 let y0=null,dy=0;film.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.isPrimary){y0=e.clientY;dy=0}});
 film.addEventListener('pointermove',e=>{if(y0===null||!e.isPrimary)return;dy=Math.max(0,e.clientY-y0);if(dy>8)big().style.translate=`0 ${dy}px`});
 const up=()=>{if(y0===null)return;y0=null;const b=big();if(!b)return;if(dy>96){close();return}if(dy>8&&!still.matches)b.animate({translate:[`0 ${dy}px`,'0 0']},{duration:320,easing:GL});b.style.translate=''};
 film.addEventListener('pointerup',up);film.addEventListener('pointercancel',()=>{dy=0;up()})}
