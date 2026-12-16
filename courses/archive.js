(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const lessons = window.lectures;
  const language = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'zh';
  const en = language === 'en';
  $('.brand').href = en ? 'index.html?lang=en' : 'index.html';
  const other = lang => lang === 'en' ? 'zh' : 'en';
  const copy = en ? {
    name: 'Chao Liu', site: 'All lectures', home: 'Homepage', space: 'Bilibili',
    credit: 'Chao Liu · Huazhong University of Science and Technology',
    title: 'BKL · Earlier edition', subtitle: 'Lecture 1 · From the Einstein vacuum equations to the Kasner solution',
    start: 'Start course', bilibili: 'Watch on Bilibili', edition: 'English',
    library: 'Course videos', skip: 'Skip to course videos', search: 'Search lessons',
    topics: ['All', 'Vacuum solutions', 'Kasner exponents', 'Geometry & singularities', 'Horizons & waves'],
    topic: 'Filter by topic', view: 'Display', grid: 'Grid view', list: 'List view',
    noMatches: 'No matching videos', reset: 'Clear filters',
    prev: 'Previous', next: 'Next', close: 'Close player', play: 'Play',
    switch: 'Switch to the Chinese course', languages: 'Course language'
  } : {
    name: '刘超', site: '全部课程', home: '个人主页', space: 'B 站空间',
    credit: '刘超 · 华中科技大学',
    title: 'BKL 猜想 · 早期分节版', subtitle: '第一讲 · 从爱因斯坦真空方程到卡斯纳解',
    start: '开始学习', bilibili: '在 B 站观看', edition: '中文授课',
    library: '课程目录', skip: '跳到课程目录', search: '搜索视频标题或课号',
    topics: ['全部', '真空解', '卡斯纳指数', '几何与奇性', '视界与波动'],
    topic: '按主题筛选', view: '显示方式', grid: '网格视图', list: '列表视图',
    noMatches: '没有找到匹配的视频', reset: '清除筛选',
    prev: '上一节', next: '下一节', close: '关闭播放器', play: '播放',
    switch: '切换到英文课程', languages: '课程语言'
  };

  const videoUrl = video => 'https://www.bilibili.com/video/' + video.bvid + '/';
  const duration = s => [Math.floor(s / 60), s % 60].map(n => String(n).padStart(2, '0')).join(':');
  const code = (i, lang) => i ? lessons[i].number : (lang === 'en' ? 'Intro' : '序');
  const label = (element, text) => {
    element.title = text;
    element.setAttribute('aria-label', text);
  };

  document.documentElement.lang = en ? 'en' : 'zh-CN';
  document.title = copy.title + ' · ' + copy.name + ' | ' + copy.site;
  document.querySelectorAll('[data-key]').forEach(node => node.textContent = copy[node.dataset.key]);
  document.querySelectorAll('[data-home]').forEach(a => {
    a.href = en ? '../index.html' : '../index-zh.html';
    if (a.closest('nav')) label(a, copy.home);
  });
  $('.languages').setAttribute('aria-label', copy.languages);
  $(en ? '.languages a[lang=en]' : '.languages a[lang=zh-CN]').setAttribute('aria-current','page');
  $('#version').href = en ? 'archive.html' : 'archive.html?lang=en';
  label($('#version'), copy.edition + ' · ' + copy.switch);
  label($('#channel'), copy.space);
  const seconds = lessons.reduce((sum, row) => sum + row[language].seconds, 0);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  $('#count').textContent = en ? lessons.length + ' videos' : lessons.length + ' 节视频';
  $('#runtime').textContent = en ? hours + ' hr ' + minutes + ' min' : hours + ' 小时 ' + minutes + ' 分钟';
  $('#runtime').title = hours + ':' + duration(seconds % 3600);
  $('#watch').href = videoUrl(lessons[0][language]);
  $('#watch').title = copy.bilibili + ' · ' + lessons[0][language].title;
  $('#start').onclick = () => openLesson(0);
  $('#start').setAttribute('aria-haspopup','dialog');

  // Search both titles, even when the other recording is selected.
  const search = $('#query');
  const mobile = window.matchMedia('(max-width: 600px)');
  function placeholder() {
    search.placeholder = mobile.matches ? (en ? 'Search' : '搜索') : copy.search;
  }
  placeholder();
  mobile.addEventListener('change', placeholder);
  search.setAttribute('aria-label', copy.search);
  const topics = $('#topics');
  const collection = $('#lessons');
  let topic = -1;
  topics.setAttribute('aria-label', copy.topic);
  copy.topics.forEach((name, i) => {
    const button = document.createElement('button');
    button.textContent = name;
    button.onclick = () => { topic = i - 1; filter(); };
    topics.append(button);
  });
  $('.layout').setAttribute('aria-label', copy.view);
  [$('#tiles'), $('#rows')].forEach((button, i) => {
    label(button, i ? copy.list : copy.grid);
    button.onclick = () => {
      collection.classList.toggle('rows', i === 1);
      for (const btn of $('.layout').children) btn.setAttribute('aria-pressed', btn === button);
    };
  });

  const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[\s_–-]/g, '');
  const cards = lessons.map((row, i) => {
    const video = row[language];
    const card = $('#lesson').content.firstElementChild.cloneNode(true);
    const find = selector => card.querySelector(selector);
    const tag = code(i, language);
    find('.number').textContent = tag;
    find('.caption').textContent = video.title;
    find('.duration').textContent = duration(video.seconds);
    // The four sheets each contain a 2 × 2 grid of cover illustrations.
    const art = find('.art');
    art.style.backgroundImage = 'url("art/part-' + (1 + Math.floor(i / 4)) + '.webp")';
    art.style.backgroundPosition = (i % 2 ? '100%' : '0') + ' ' + (i % 4 >= 2 ? '100%' : '0');
    const play = find('.lesson');
    play.setAttribute('aria-label', [copy.play, tag, video.title, duration(video.seconds)].join(' '));
    play.onclick = () => openLesson(i);
    find('.original').href = videoUrl(video);
    label(find('.original'), copy.bilibili + ' · ' + video.title);
    collection.append(card);
    const terms = [tag, row.number, row.zh.title, row.en.title, row.zh.bvid, row.en.bvid, copy.topics[row.topic + 1]];
    return {card, number: row.number, topic: row.topic, text: normalize(terms.join('|'))};
  });

  function filter() {
    Array.from(topics.children).forEach((btn, i) => btn.setAttribute('aria-pressed', i === topic + 1));
    const query = normalize(search.value);
    const byNumber = /^1\.\d+$/.test(query);
    let n = 0;
    for (const entry of cards) {
      entry.card.hidden = (topic !== -1 && topic !== entry.topic) ||
        (byNumber ? entry.number !== query : !entry.text.includes(query));
      if (!entry.card.hidden) n++;
    }
    $('#empty').hidden = n !== 0;
    $('#matches').textContent = en ? n + ' videos' : '共 ' + n + ' 节视频';
  }
  search.oninput = filter;
  $('#reset').onclick = () => { search.value = ''; topic = -1; filter(); search.focus(); };
  filter();

  // The URL fragment also works for a locally opened copy of the site.
  const viewer = $('#viewer');
  const screen = $('#screen');
  let current, audio;
  label($('#dismiss'), copy.close);
  function openLesson(i, lang = language) {
    const row = lessons[i];
    if (!row) return;
    const video = row[lang];
    const fragment = '#' + video.bvid;
    if (location.hash !== fragment) {
      if (viewer.open) history.replaceState(history.state, '', fragment);
      else history.pushState({fromCatalog:true}, '', fragment);
    }
    current = i;
    audio = lang;
    const title = code(i, lang) + ' · ' + video.title;
    $('#now').textContent = title;
    $('#now').lang = lang;
    $('#previous').disabled = i === 0;
    $('#next').disabled = i === lessons.length - 1;
    $('#direct').href = videoUrl(video);
    $('#swap span').textContent = lang === 'zh' ? 'English' : '中文版';
    $('#swap span').lang = other(lang);
    label($('#swap'), other(lang) === 'en' ? 'Watch this lesson in English' : '观看本节中文版');
    const player = document.createElement('iframe');
    player.title = title + ' · Bilibili';
    player.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
    player.allowFullscreen = true;
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    const params = new URLSearchParams({bvid:video.bvid, cid:video.cid, autoplay:1, danmaku:0, poster:1});
    player.src = 'https://player.bilibili.com/player.html?' + params;
    screen.replaceChildren(player);
    if (!viewer.open) viewer.showModal();
  }

  function closeLesson() {
    viewer.close();
    screen.replaceChildren();
  }
  function dismiss() {
    if (history.state?.fromCatalog) history.back();
    else {
      history.replaceState(null, '', location.pathname + location.search);
      closeLesson();
    }
  }
  function followLink() {
    const id = location.hash.slice(1);
    const i = lessons.findIndex(row => row.zh.bvid === id || row.en.bvid === id);
    if (i === -1) closeLesson();
    else openLesson(i, lessons[i].zh.bvid === id ? 'zh' : 'en');
  }
  $('#dismiss').onclick = dismiss;
  $('#previous').onclick = () => openLesson(current - 1, audio);
  $('#next').onclick = () => openLesson(current + 1, audio);
  $('#swap').onclick = () => openLesson(current, other(audio));
  viewer.oncancel = event => { event.preventDefault(); dismiss(); };
  viewer.onclick = event => { if (event.target === viewer) dismiss(); };
  window.addEventListener('hashchange', followLink);
  followLink();
})();
