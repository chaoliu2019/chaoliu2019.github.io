(() => {
  const en = new URLSearchParams(location.search).get('lang') === 'en';
  const selector = document.getElementById('language');
  if(en){
    document.documentElement.lang='en';
    document.title='Quantum Mechanics · Chao Liu';
    document.getElementById('home').href='../../index.html';
    document.getElementById('bkl').href='../index.html?lang=en';
    document.getElementById('riemann').href='../riemann/index.html?lang=en';
    document.getElementById('gr').href='../gr/index.html?lang=en';
    document.getElementById('qm').href='index.html?lang=en';
    document.querySelector('.tools').setAttribute('aria-label','Navigation');
    document.querySelector('.series-switch').setAttribute('aria-label','Video courses');
    document.querySelectorAll('[data-en]').forEach(e=>e.textContent=e.dataset.en);
    Object.assign(selector,{lang:'zh-CN',hreflang:'zh-CN',textContent:'中文'});
    document.querySelectorAll('article').forEach(article=>{
      const a=article.querySelector('h2'),b=article.querySelector('p');
      [a.textContent,b.textContent]=[b.textContent,a.textContent];
      b.lang='zh-CN';
      article.querySelector('.row').before(article.querySelector('[data-id$="en"]'));
    });
  }
  function anchor(){
    const hash=/^#lecture-\d+$/.test(location.hash)?location.hash:'';
    selector.href=(en?'index.html':'index.html?lang=en')+hash;
  }
  anchor();
  window.addEventListener('hashchange',anchor);
  document.querySelectorAll('.row').forEach(row=>{
    const id=row.dataset.id, medium=id.endsWith('en')?'English':en?'Chinese':'中文';
    const source=(window.RG_MEDIA||{})[id];
    const video=row.querySelector('.video');
    if(source && /^BV[a-zA-Z0-9]{10}$/.test(source.bvid)){
      video.href='https://www.bilibili.com/video/'+source.bvid+'/';
      video.target='_blank';
      video.rel='noopener';
      video.textContent=(en||id.endsWith('en'))?'Full video':'完整视频';
    }
    row.querySelectorAll('a').forEach(link=>{
      const number=parseInt(id,10), label=en||id.endsWith('en')?'Lecture '+number+', '+medium:'第'+number+'讲，中文';
      link.setAttribute('aria-label',label+' · '+link.textContent.trim());
    });
  });
})();
