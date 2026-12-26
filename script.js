// Edit these defaults to change the bouquet for everyone who opens your site.
const BOUQUET = {
  recipient: 'FOR MY PUCHKU 💕',
  opening: "Real flowers die. These don't.",
  closing: 'Yours, forever.',
  color: 'pink', // pink, red or white
};

(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const music = $('#music');
  const gate = $('#music-gate');
  const startButton = $('#start-website');
  let started = false;
  const sound = $('#sound');
  const form = $('#customize');
  const editor = $('#editor');
  const movie = $('#movie');
  const video = movie.querySelector('video');
  const copy = $('#copy');
  let playing = false;
  let settings;
  const fields = ['recipient','opening','closing'];
  function getSettings(data) {
    const next = {...BOUQUET};
    for (const key of fields) {
      const text = data.get(key)?.trim();
      if (text) next[key] = text.slice(0,form.elements.namedItem(key).maxLength);
    }
    const color = data.get('color');
    if (['pink','red','white'].includes(color)) next.color = color;
    return next;
  }
  function setMusic(enabled) {
    playing=enabled;
    sound.setAttribute('aria-pressed', String(enabled));
    sound.title=enabled?'Mute music':'Play music';
    sound.setAttribute('aria-label',sound.title);
    if (!enabled) music.pause();
    else music.play().catch(error=>{ if (error.name!=='AbortError') setMusic(false); });
  }
  function play(data, first=false) {
    settings=data;
    document.body.dataset.color=data.color;
    document.title=`${data.recipient} — A bouquet that never fades`;
    Bouquet.play(data,first);
    music.currentTime=0;
    if (playing) setMusic(true);
  }
  function load() {
    const data = getSettings(new URLSearchParams(location.hash.slice(1)));
    if (started) play(data, true);
    else settings = data;
  }
  startButton.addEventListener('click', () => {
    if (started) return;
    started = true;
    playing = true;
    music.currentTime = 0;
    const audioStart = music.play();
    gate.hidden = true;
    play(settings || BOUQUET, true);
    if (audioStart && typeof audioStart.catch === 'function') {
      audioStart.catch(() => setMusic(false));
    }
  });
  function address(settings) {
    const url = new URL(location.href);
    url.hash=new URLSearchParams(settings).toString();
    return url.href;
  }
  function resume() {
    if(document.hidden || editor.open || movie.open) return;
    Bouquet.resume();
    if (playing) setMusic(true);
  }
  function pause() { Bouquet.pause(); music.pause(); }
  function clearCopy() {
    copy.classList.remove('copied');
    copy.querySelector('span').textContent='Copy link';
    $('#manual').hidden=true;
    $('#notice').textContent='';
  }
  function personalize() {
    pause();
    clearCopy();
    for (const name of fields) {
      const input=form.elements.namedItem(name);
      input.setCustomValidity('');
      input.value=settings[name];
    }
    form.elements.namedItem('color').value=settings.color;
    editor.showModal();
  }
  $('#edit').addEventListener('click',personalize);
  $('#tag').addEventListener('click',personalize);
  $('#replay').addEventListener('click',()=>play(settings));
  sound.addEventListener('click',()=>{
    if(!playing) music.currentTime=Bouquet.time()%15;
    setMusic(!playing);
  });
  $('#original').addEventListener('click',()=>{
    pause();
    movie.showModal();
    video.currentTime=0;
    video.play().catch(()=>{});
  });
  for (const dialog of [editor,movie]) {
    dialog.querySelector('.close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{
      if(e.target!==dialog) return;
      const r=dialog.getBoundingClientRect();
      if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
    });
    dialog.addEventListener('close',()=>{
      if(dialog===movie) video.pause();
      resume();
    });
  }
  form.addEventListener('input',e=>{
    e.target.setCustomValidity(e.target.value.trim()?'':'Please enter a message.');
    clearCopy();
  });
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const data = getSettings(new FormData(form));
    editor.close();
    if (location.protocol!=='file:') history.replaceState(null,'',address(data));
    play(data);
  });
  copy.addEventListener('click',async()=>{
    if(!form.reportValidity()) return;
    const url=address(getSettings(new FormData(form)));
    if(location.protocol==='file:') {
      $('#notice').textContent='Open this page on GitHub Pages to create a shareable link.';
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      copy.classList.add('copied');
      copy.querySelector('span').textContent='Copied';
    } catch {
      const manual=$('#manual');
      manual.hidden=false;
      manual.value=url;
      manual.select();
      $('#notice').textContent='Copy this link to share your bouquet:';
    }
  });
  window.addEventListener('hashchange',load);
  document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
  load();
})();
