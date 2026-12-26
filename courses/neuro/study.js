/* Public playback loads only after a user action. The embedded player
   controls its clock, so the study tools follow explicit selections. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const {fps,end,rows,cues,chapters,eq,guides} = JSON.parse($('data').textContent);
  const {key,alternate}=document.body.dataset;
  const en=key.endsWith('en'), tr=(zh,eng)=>en?eng:zh;
  const media=(window.RG_MEDIA || {})[key] || {};
  const hasVideo=/^BV[a-zA-Z0-9]{10}$/.test(media.bvid);
  const list=$('list'), search=$('search');
  const lines=new Map(rows.map((row,i)=>[row.n,i]));
  const buttons=new Map(), fragments=rows.map(()=>[]);
  cues.forEach((c,i)=>fragments[c.r].push(i));
  const pad=n=>String(n).padStart(2,'0');
  const time=f=>[Math.floor(f/fps/3600),Math.floor(f/fps/60)%60,Math.floor(f/fps)%60].map(pad).join(':');
  const byId=new Map(rows.map((r,i)=>[r.id,i]));
  const points=rows.flatMap((step,r)=>step.g===undefined?[]:[{...step,r}]);
  const inTab={chapters,points,cues,eq};
  let tab='chapters', row=0, section=0, frame=0, active=null, follow=true;
  let imagesLoading=false;
  function before(items,f){
    let l=0,r=items.length;
    while(l<r){const m=(l+r)>>1;if(items[m].f<=f)l=m+1;else r=m}
    return Math.max(0,l-1);
  }
  function target(f,embed){
    const t=Math.max(0,Math.floor(f/fps));
    if(!embed)return 'https://www.bilibili.com/video/'+media.bvid+'/?t='+t;
    const p=new URLSearchParams({isOutside:'true'});
    for(const k of ['aid','bvid','cid'])if(media[k])p.set(k,media[k]);
    for(const [k,v] of Object.entries({p:1,t,danmaku:0,autoplay:1}))p.set(k,v);
    return 'https://player.bilibili.com/player.html?'+p;
  }
  function highlight(force=false){
    const i=before(inTab[tab],frame);
    const current=((tab==='eq'||tab==='points')&&inTab[tab][i]?.r!==row)?null:buttons.get(i);
    if(current===active&&!force)return;
    if(active)active.removeAttribute('aria-current');
    active=current;
    if(current)current.setAttribute('aria-current','true');
    const anchor=current || (force?buttons.get(i):null);
    if(!anchor||!follow)return;
    const a=anchor.getBoundingClientRect(),b=list.getBoundingClientRect();
    if(force||a.top<b.top||a.bottom>b.bottom)list.scrollTop+=a.top-b.top-(list.clientHeight-a.height)*.4;
  }
  function sync(f){
    frame=Math.min(end-1,Math.max(0,Math.floor(f+.0001)));
    section=before(chapters,frame);
    row=Math.max(chapters[section].r,before(rows,frame));
    const {p,n,id,g,book}=rows[row];
    const ref=g!==undefined?'#step='+id:'#line='+n;
    $('language').href=alternate+ref;
    $('guidebook').href=key+'-guide.pdf'+(book?'#page='+book:'');
    $('guidebook').textContent=book?tr('图解手册第 '+book+' 页 ↗','Guidebook p. '+book+' ↗'):tr('图解手册 ↗','Guidebook ↗');
    $('page').href=key+'.pdf#page='+p;
    $('page').textContent=tr('讲义第 '+p+' 页 ↗','Notes p. '+p+' ↗');
    $('position').textContent=time(frame)+' · '+tr('第 '+(row+1)+' 步','Step '+(row+1))+' / '+rows.length;
    $('title').textContent=g===undefined?chapters[section].t:guides[g].t+'  ·  '+rows[row].step+' / '+guides[g].count+'  '+rows[row].title;
    $('title').classList.toggle('point-title',g!==undefined);
    $('selection').href=ref;
    $('passage').textContent=fragments[row].map(i=>cues[i].t).join(en?' ':'');
    $('prev').disabled=row===0;
    $('next').disabled=row===rows.length-1;
    if(hasVideo){
      $('direct').href=target(frame,false);
      $('outside').href=target(frame,true);
    }
    $('passage').hidden=hasVideo&&g===undefined;
    highlight();
  }
  function jump(f,play=true){
    sync(f);
    if(play){
      const hash=$('selection').getAttribute('href');
      if(location.hash!==hash)try{history.replaceState(null,'',hash)}catch{}
    }
    if(hasVideo&&play){
      const iframe=document.createElement('iframe');
      iframe.title=document.title+' · Bilibili';
      iframe.allow='autoplay; fullscreen; picture-in-picture; encrypted-media';
      iframe.allowFullscreen=true;
      iframe.referrerPolicy='strict-origin-when-cross-origin';
      iframe.src=target(frame,true);
      $('frame').replaceChildren(iframe);
      $('cover').hidden=true;
    }else{
      $('frame').replaceChildren();
      $('cover').hidden=false;
    }
  }
  function mode(){
    $('direct').hidden=$('outside').hidden=!hasVideo;
    $('passage').hidden=hasVideo;
    $('replay').hidden=!hasVideo;
    $('play').textContent=hasVideo?tr('在本页播放','Play here'):tr('查看字幕','Read captions');
    $('hint').textContent=hasVideo?tr('页码和语言切换跟随最近一次点选。嵌入受限时可用独立播放。','Pages and language changes follow your last selection. If needed, open the separate player.'):
      tr('视频暂未上线，可先查看字幕和讲义。','Recording not yet available. Read the captions and notes.');
  }
  $('cover').onclick=()=>hasVideo?jump(frame):select('cues');
  $('prev').onclick=()=>jump(rows[Math.max(0,row-1)].f);
  $('next').onclick=()=>jump(rows[Math.min(rows.length-1,row+1)].f);
  $('replay').onclick=()=>jump(rows[row].f);
  function norm(s){
    return s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]+/gu,'');
  }
  const dict=cues.map(c=>norm(c.t)), text=dict.join('');
  let offset=0;
  const indices=dict.map(t=>{const a=offset;offset+=t.length;return a});
  const eqText=rows.map((r,i)=>fragments[i].map(j=>dict[j]).join(''));
  function match(i,q){
    const a=indices[i],z=a+dict[i].length;
    const pos=text.slice(a,z+q.length-1).indexOf(q);
    return pos>=0&&pos<dict[i].length;
  }
  function add(b,t,q){
    const label=document.createElement('span');
    label.className='label';
    const start=q?t.toLowerCase().indexOf(q.toLowerCase()):-1;
    if(start<0)label.textContent=t;
    else{
      const mark=document.createElement('mark');
      mark.textContent=t.slice(start,start+q.length);
      label.append(t.slice(0,start),mark,t.slice(start+q.length));
    }
    b.append(label);
  }
  function show(){
    const q=search.value.trim(),needle=norm(q);
    const frag=document.createDocumentFragment();
    for(const name in inTab)$(name).setAttribute('aria-pressed',String(tab===name));
    buttons.clear();active=null;
    if(tab==='eq'&&!window.RG_FORMULAS&&!imagesLoading){
      imagesLoading=true;
      const script=document.createElement('script');
      script.src=key+'-formula.js';
      script.onload=()=>{if(tab==='eq')show()};
      script.onerror=()=>{imagesLoading=false};
      document.head.append(script);
    }
    inTab[tab].forEach((item,i)=>{
      if(needle&&tab==='cues'&&!match(i,needle))return;
      if(needle&&tab==='eq'&&!eqText[item.r].includes(needle))return;
      if(needle&&tab==='points'&&!norm(guides[item.g].t+item.title+eqText[item.r]).includes(needle))return;
      const b=document.createElement('button'), stamp=document.createElement('time');
      stamp.textContent=time(item.f);
      b.dataset.frame=String(item.f);
      if(tab==='chapters'){add(b,item.t,q);b.append(stamp)}
      if(tab==='points'){
        b.className='spoken guide';
        b.dataset.step=item.id;
        const guide=guides[item.g];
        stamp.textContent+='  ·  '+guide.t;
        b.append(stamp);add(b,item.step+' / '+guide.count+'   '+item.title,q);
      }
      if(tab==='cues'){b.className='spoken';b.append(stamp);add(b,item.t,q)}
      if(tab==='eq'){
        b.className='equation';
        stamp.textContent+=' · '+tr('讲义第 '+rows[item.r].p+' 页','Notes p. '+rows[item.r].p);
        b.append(stamp);
        const desc=fragments[item.r].map(j=>cues[j].t).join(en?' ':'');
        const picture=window.RG_FORMULAS?.[i];
        if(picture){
          const im=document.createElement('img');
          im.alt=desc;im.width=item.w;im.height=item.h;
          im.loading='lazy';im.src='data:image/png;base64,'+picture;
          b.append(im);
        }else add(b,desc,q);
      }
      b.onclick=()=>{
        follow=!q;jump(item.f);
        if(window.innerWidth<=900)$('screen').scrollIntoView({block:'start'});
      };
      frag.append(b);buttons.set(i,b);
    });
    list.replaceChildren(frag);
    $('empty').hidden=buttons.size>0;
    $('count').textContent=buttons.size+' / '+inTab[tab].length+' '+({chapters:tr('节','sections'),points:tr('步图解','diagram steps'),cues:tr('条字幕','captions'),eq:tr('条公式','formulas')})[tab];
    list.scrollTop=0;
    highlight(!needle);
  }
  function select(name){
    tab=name;follow=true;search.value='';
    search.placeholder=tab==='points'?tr('搜索图解、步骤或讲词','Find a diagram, step or phrase'):tab==='eq'?tr('按公式读法搜索','Search by spoken formula'):tr('搜索全部字幕','Search all captions');
    search.setAttribute('aria-label',search.placeholder);
    show();
  }
  for(const name in inTab)$(name).onclick=()=>select(name);
  $('eq').hidden=!eq.length;
  search.oninput=()=>{if(tab==='chapters')tab='cues';follow=!search.value;show()};
  search.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing&&search.value.trim()&&buttons.size)buttons.values().next().value.click();
  };
  $('follow').onclick=()=>select(tab);
  for(const name of ['wheel','touchmove','keydown'])list.addEventListener(name,()=>{follow=false},{passive:true});
  function route(){
    const hash=new URLSearchParams(location.hash.slice(1));
    if(location.hash==='#motion'){$('motion').open=true;select('points');return}
    const i=byId.get(hash.get('step'))??lines.get(Number(hash.get('line'))),s=Number(hash.get('section'));
    const f=i!==undefined?rows[i].f:Number.isInteger(s)&&s>0&&s<=chapters.length?chapters[s-1].f:0;
    jump(f,false);
    select(rows[row].g!==undefined?'points':location.hash==='#captions'?'cues':location.hash==='#formulas'&&eq.length?'eq':'chapters');
  }
  window.addEventListener('hashchange',route);
  $('motion').querySelectorAll('a').forEach(link=>link.addEventListener('click',e=>{
    if(e.defaultPrevented||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.button>0)return;
    const i=byId.get(new URLSearchParams(link.hash.slice(1)).get('step'));
    if(i===undefined)return;
    e.preventDefault();select('points');jump(rows[i].f);$('screen').scrollIntoView({block:'start'});
  }));
  $('selection').onclick=e=>{
    if(e.defaultPrevented||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.button>0)return;
    e.preventDefault();jump(rows[row].f);
  };
  mode();jump(0,false);route();
})();
