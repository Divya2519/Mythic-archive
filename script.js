(function(){

const STORAGE_KEY = 'mythicArchiveProgress';

function loadProgress(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  }catch(e){ return {}; }
}
function saveProgress(state){
  try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }catch(e){ /* ignore */ }
}

const store = {
  theme: 'day',
  reducedMotion: false,
  audioOn: false,
  currentBook: null,
  progress: loadProgress()
};

const BOOKS = [
  {
    id: 'pride-and-prejudice',
    title: 'Pride & Prejudice',
    author: 'Jane Austen',
    rune: '✦',
    coverGradient: 'linear-gradient(160deg, var(--blush), var(--lavender))',
    summary: 'Wit, misjudgment, and a slow-dawning understanding between two people too proud to admit they were wrong.',
    status: 'Playable',
    playable: true,
    chapters: [
      {
        id: 'assembly',
        title: 'The Assembly',
        bg: 'radial-gradient(circle at 30% 20%, #6b4d73, #241b33 70%)',
        text: "Candlelight, a crowded room, and a stranger who dances with no one. Elizabeth watches him decide the whole room isn't worth his trouble — and decides something about him in return.",
        characters: [
          { name:'Elizabeth', hint:'She notices everything, and forgives very little at first.', x:'20%' },
          { name:'Darcy', hint:'Reserved, not unkind — though the room reads it as unkind.', x:'62%' }
        ],
        dialogue: { speaker:'Darcy', line:'"She is tolerable, I suppose — but not handsome enough to tempt me."' },
        hiddenObject: { x:'48%', y:'70%', reveal:'A dropped dance card — someone left before the music ended.' }
      },
      {
        id: 'letters',
        title: 'Letters & Second Thoughts',
        bg: 'radial-gradient(circle at 70% 30%, #3a2e52, #241b33 70%)',
        text: 'Rain against a study window. A letter, written and rewritten, tries to undo a first impression with honesty instead of charm. Somewhere else, that same honesty is finally being read.',
        characters: [
          { name:'Darcy', hint:'He writes plainly here — no performance left in it.', x:'30%' },
          { name:'Elizabeth', hint:'Reading twice. Reconsidering everything.', x:'65%' }
        ],
        dialogue: { speaker:'Elizabeth', line:'"Till this moment, I never knew myself."' },
        hiddenObject: { x:'55%', y:'55%', reveal:'A folded letter, read so many times the creases have softened.' }
      },
      {
        id: 'pemberley',
        title: 'Pemberley',
        bg: 'radial-gradient(circle at 40% 60%, #2e3a3b, #241b33 75%)',
        text: 'Sunlight on an estate neither expected to visit together. Pride has quieted. What is left, underneath it, turns out to be worth staying for.',
        characters: [
          { name:'Elizabeth', hint:'Surprised to find warmth where she expected coldness.', x:'25%' },
          { name:'Darcy', hint:'Trying, plainly and a little nervously, to be understood.', x:'60%' }
        ],
        dialogue: { speaker:'Darcy', line:'"You have bewitched me, body and soul."' },
        hiddenObject: { x:'50%', y:'40%', reveal:'A single pressed flower, kept between the pages ever since.' }
      }
    ]
  },
  {
    id: 'the-inmate',
    title: 'The Inmate',
    author: 'Frieda McFadden',
    rune: '☾',
    coverGradient: 'linear-gradient(160deg, #2e3a3b, #3E2F4F)',
    summary: 'A psychological thriller where the past a nurse tried to bury walks back through the door in a prison uniform.',
    status: 'Coming soon',
    playable: false,
    chapters: []
  },
  {
    id: 'midsummer',
    title: "A Midsummer Night's Dream",
    author: 'William Shakespeare',
    rune: '❋',
    coverGradient: 'linear-gradient(160deg, var(--sage), var(--lavender))',
    summary: 'Four lovers, a meddling fairy king, and a forest that rewrites the rules of the heart by moonlight.',
    status: 'Coming soon',
    playable: false,
    chapters: []
  }
];

const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

const navbar = $('#navbar');
const shelfGrid = $('#shelf-grid');
const bookOpening = $('#book-opening');
const openingBook = $('#opening-book');
const openingCover = $('#opening-cover');
const openingTitle = $('#opening-title');
const openingAuthor = $('#opening-author');
const leaf1 = $('#leaf-1');
const skipIntroBtn = $('#skip-intro');
const storySection = $('#story');
const scenesContainer = $('#scenes-container');
const chapterRail = $('#chapter-rail');
const ringFill = $('#ring-fill');
const progressPct = $('#progress-pct');
const achievementPopup = $('#achievement-popup');
const achText = $('#ach-text');
const dialogueLive = $('#dialogue-live');
const audioToggle = $('#audio-toggle');
const audioLabel = $('#audio-label');
const themeToggle = $('#theme-toggle');
const reduceMotionToggle = $('#reduce-motion-toggle');


const prefersReducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
function applyReducedMotion(on){
  store.reducedMotion = on;
  document.documentElement.classList.toggle('reduced-motion', on);
  reduceMotionToggle.setAttribute('aria-pressed', String(on));
  if(window.ScrollTrigger){ ScrollTrigger.getAll().forEach(st => st.refresh()); }
}
applyReducedMotion(prefersReducedQuery.matches);
prefersReducedQuery.addEventListener('change', e => applyReducedMotion(e.matches));
reduceMotionToggle.addEventListener('click', () => applyReducedMotion(!store.reducedMotion));


themeToggle.addEventListener('click', () => {
  store.theme = store.theme === 'day' ? 'night' : 'day';
  document.documentElement.setAttribute('data-theme', store.theme === 'night' ? 'night' : 'light');
  themeToggle.textContent = store.theme === 'night' ? '☀️' : '🌙';
});

let audioCtx = null, padGain = null, padOsc1 = null, padOsc2 = null;
function ensureAudioGraph(){
  if(audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  padGain = audioCtx.createGain();
  padGain.gain.value = 0;
  padGain.connect(audioCtx.destination);
  padOsc1 = audioCtx.createOscillator();
  padOsc2 = audioCtx.createOscillator();
  padOsc1.type = 'sine'; padOsc1.frequency.value = 110;
  padOsc2.type = 'sine'; padOsc2.frequency.value = 165;
  padOsc1.connect(padGain); padOsc2.connect(padGain);
  padOsc1.start(); padOsc2.start();
}
audioToggle.addEventListener('click', () => {
  store.audioOn = !store.audioOn;
  audioToggle.setAttribute('aria-pressed', String(store.audioOn));
  audioToggle.textContent = store.audioOn ? '🔊' : '🔈';
  audioLabel.textContent = store.audioOn ? 'Ambient audio on' : 'Ambient audio off';
  if(store.audioOn){
    ensureAudioGraph();
    if(audioCtx.state === 'suspended') audioCtx.resume();
    padGain.gain.linearRampToValueAtTime(0.035, audioCtx.currentTime + 1.2);
  } else if(audioCtx){
    padGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.6);
  }
});

window.addEventListener('scroll', () => {
  navbar.classList.toggle('visible', window.scrollY > window.innerHeight * 0.5);
}, { passive:true });

const orbField = $('#orb-field');
for(let i=0;i<7;i++){
  const orb = document.createElement('div');
  orb.className = 'dream-orb';
  const size = 40 + Math.random()*90;
  orb.style.width = size+'px';
  orb.style.height = size+'px';
  orb.style.left = Math.random()*100+'%';
  orb.style.top = Math.random()*100+'%';
  orbField.appendChild(orb);
}

const landingTimeline = gsap.timeline({ defaults:{ ease:'power2.out' } });
landingTimeline
  .to('#eyebrow', { opacity:1, y:0, duration:.6 }, .1)
  .from('#eyebrow', { y:14 }, '<')
  .to('#floating-book', { opacity:1, duration:.8 }, .25)
  .from('#floating-book', { y:40, scale:.85 }, '<')
  .to('#site-title', { opacity:1, duration:.9 }, .4)
  .from('#site-title', { y:30, letterSpacing:'.08em' }, '<')
  .to('#site-tagline', { opacity:1, duration:.8 }, .75)
  .from('#site-tagline', { y:18 }, '<')
  .to('#start-reading', { opacity:1, duration:.7 }, 1.0)
  .from('#start-reading', { y:14 }, '<')
  .to('#scroll-cue', { opacity:1, duration:.6 }, 1.2);

gsap.to('.dream-orb', {
  y: () => gsap.utils.random(-40,40),
  x: () => gsap.utils.random(-30,30),
  duration: () => gsap.utils.random(6,10),
  repeat:-1, yoyo:true, ease:'sine.inOut', stagger:{ each:0.4, from:'random' }
});

$('#start-reading').addEventListener('click', () => {
  $('#bookshelf').scrollIntoView({ behavior: store.reducedMotion ? 'auto' : 'smooth' });
});
$('#scroll-cue').addEventListener('click', () => {
  $('#bookshelf').scrollIntoView({ behavior: store.reducedMotion ? 'auto' : 'smooth' });
});

BOOKS.forEach((book, idx) => {
  const card = document.createElement('div');
  card.setAttribute('role','listitem');
  card.innerHTML = `
    <button class="book-card" data-book="${book.id}" aria-label="${book.playable ? 'Open ' + book.title + ' by ' + book.author : book.title + ' by ' + book.author + ' — coming soon'}">
      <div class="book-cover" style="background:${book.coverGradient}; color:${book.playable ? 'var(--ink)' : 'var(--parchment)'};">
        <span class="rune-mark" aria-hidden="true">${book.rune}</span>
        <h3>${book.title}</h3>
        <span class="author">${book.author}</span>
      </div>
      <p class="book-summary">${book.summary}</p>
      <span class="status-tag">${book.status}</span>
    </button>
  `;
  shelfGrid.appendChild(card);
});

$$('.book-card').forEach(card => {
  card.addEventListener('mousemove', (e) => {
    if(store.reducedMotion) return;
    const rect = card.getBoundingClientRect();
    const px = (e.clientX - rect.left)/rect.width - .5;
    const py = (e.clientY - rect.top)/rect.height - .5;
    gsap.to(card, { rotateY: px*14, rotateX: -py*14, scale:1.04, duration:.35, ease:'power2.out' });
  });
  card.addEventListener('mouseleave', () => {
    gsap.to(card, { rotateY:0, rotateX:0, scale:1, duration:.5, ease:'power2.out' });
  });
  card.addEventListener('click', () => {
    const bookId = card.dataset.book;
    const book = BOOKS.find(b => b.id === bookId);
    if(!book.playable){
      openingLive('This book is still being bound — check back soon.');
      return;
    }
    openBook(book);
  });
});

function openingLive(msg){
  dialogueLive.textContent = msg;
}

function openBook(book){
  store.currentBook = book;
  openingTitle.textContent = book.title;
  openingAuthor.textContent = book.author;
  openingCover.style.background = book.coverGradient;
  bookOpening.classList.add('active');
  bookOpening.setAttribute('aria-hidden','false');
  skipIntroBtn.focus();

  gsap.set(openingBook, { scale:.4, opacity:0 });
  gsap.set(openingCover, { rotateY:0 });
  gsap.set(leaf1, { rotateY:0 });

  const tl = gsap.timeline({
    defaults:{ ease:'power2.inOut' },
    onComplete: () => enterStory(book)
  });
  window._openingTl = tl;

  if(store.reducedMotion){
    tl.to(openingBook, { opacity:1, scale:1, duration:.3 });
    return;
  }

  tl.to(openingBook, { opacity:1, scale:1, duration:.7 })
    .to(openingCover, { rotateY:-140, duration:.9 }, '+=.15')
    .to(leaf1, { rotateY:-100, duration:.5 }, '-=.3')
    .to(leaf1, { rotateY:-170, duration:.5 })
    .to(openingBook, { scale:1.6, duration:.8, ease:'power3.in' }, '+=.1')
    .to(bookOpening, { opacity:0, duration:.5 }, '-=.2');
}

skipIntroBtn.addEventListener('click', () => {
  if(window._openingTl){ window._openingTl.progress(1); }
});

// ESC closes / skips opening
document.addEventListener('keydown', (e) => {
  if(e.key === 'Escape' && bookOpening.classList.contains('active')){
    if(window._openingTl) window._openingTl.progress(1);
  }
});

function enterStory(book){
  bookOpening.classList.remove('active');
  bookOpening.setAttribute('aria-hidden','true');
  bookOpening.style.opacity = '';
  storySection.classList.add('active');
  buildStory(book);
  storySection.scrollIntoView({ behavior:'auto' });
  const firstFocus = storySection.querySelector('.character-figure, .chapter-dot');
  if(firstFocus) firstFocus.focus({ preventScroll:true });
}

function buildStory(book){
  scenesContainer.innerHTML = '';
  chapterRail.innerHTML = '';

  if(!store.progress[book.id]) store.progress[book.id] = { chapters:{} };
  const bookProgress = store.progress[book.id];

  book.chapters.forEach((ch, i) => {
    // chapter rail dot
    const dot = document.createElement('button');
    dot.className = 'chapter-dot';
    dot.setAttribute('role','tab');
    dot.setAttribute('data-chapter', ch.id);
    dot.setAttribute('aria-label', 'Chapter ' + (i+1) + ': ' + ch.title);
    dot.innerHTML = `<span class="dot-label">${(i+1)+'. '+ch.title}</span>`;
    if(bookProgress.chapters[ch.id]) dot.classList.add('complete');
    dot.addEventListener('click', () => {
      const target = $('#scene-'+ch.id);
      if(target) target.scrollIntoView({ behavior: store.reducedMotion ? 'auto':'smooth' });
    });
    chapterRail.appendChild(dot);

    // scene
    const scene = document.createElement('section');
    scene.className = 'scene';
    scene.id = 'scene-'+ch.id;
    scene.setAttribute('data-chapter', ch.id);

    const chars = ch.characters.map((c,ci) => `
      <button class="character-figure" style="left:${c.x}" data-hint="${c.hint}" aria-label="${c.name}, click for a hint">
        <span class="char-label">${c.name}</span>
        <svg viewBox="0 0 60 120" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="30" cy="18" rx="14" ry="16" fill="var(--parchment)" opacity=".92"/>
          <path d="M10 110 Q10 55 30 50 Q50 55 50 110 Z" fill="var(--gold)" opacity=".85"/>
        </svg>
      </button>
    `).join('');

    scene.innerHTML = `
      <div class="scene-bg" style="background:${ch.bg}"></div>
      <button class="hidden-object" style="left:${ch.hiddenObject.x}; top:${ch.hiddenObject.y}"
        aria-label="A hidden detail — click to reveal" data-reveal="${ch.hiddenObject.reveal}"></button>
      ${chars}
      <div class="scene-content">
        <span class="chapter-tag">CHAPTER ${i+1}</span>
        <h2>${ch.title}</h2>
        <p class="scene-text">${ch.text}</p>
        <div class="dialogue-box">
          <span class="speaker">${ch.dialogue.speaker}</span>
          <p>${ch.dialogue.line}</p>
        </div>
      </div>
    `;
    scenesContainer.appendChild(scene);
  });

  wireSceneInteractions(book);
  wireScrollTriggers(book);
  updateProgressUI(book);
}

function wireSceneInteractions(book){
  $$('.character-figure').forEach(btn => {
    btn.addEventListener('click', () => {
      const hint = btn.dataset.hint;
      showEphemeralDialogue(btn, hint);
    });
  });

  $$('.hidden-object').forEach(obj => {
    obj.addEventListener('click', () => {
      if(obj.classList.contains('found')) return;
      obj.classList.add('found');
      dialogueLive.textContent = obj.dataset.reveal;
      showAchievement('Found: ' + obj.dataset.reveal);
    });
  });
}

function showEphemeralDialogue(anchor, text){
  dialogueLive.textContent = text;
  const scene = anchor.closest('.scene');
  const box = scene.querySelector('.dialogue-box p');
  const speaker = scene.querySelector('.dialogue-box .speaker');
  const original = { speaker: speaker.textContent, text: box.textContent };
  speaker.textContent = anchor.getAttribute('aria-label').split(',')[0];
  box.textContent = '"' + text + '"';
  clearTimeout(anchor._revertTimer);
  anchor._revertTimer = setTimeout(() => {
    speaker.textContent = original.speaker;
    box.textContent = original.text;
  }, 4200);
}

function wireScrollTriggers(book){
  const scenes = $$('.scene', scenesContainer);
  scenes.forEach((scene, i) => {
    const ch = book.chapters[i];
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: scene,
        start: 'top 70%',
        end: 'top 20%',
        toggleActions: 'play none none reverse',
        onEnter: () => markChapterComplete(book, ch.id, i)
      }
    });
    if(store.reducedMotion){
      tl.to(scene, { onStart: () => scene.classList.add('reveal') });
      gsap.set(scene.querySelectorAll('.chapter-tag,h2,.scene-text'), { opacity:1 });
      gsap.set(scene.querySelectorAll('.character-figure'), { opacity:1 });
      gsap.set(scene.querySelector('.dialogue-box'), { opacity:1, y:0 });
      return;
    }
    tl.add(() => scene.classList.add('reveal'))
      .to(scene.querySelector('.chapter-tag'), { opacity:1, y:0, duration:.5 }, .1)
      .from(scene.querySelector('.chapter-tag'), { y:16 }, '<')
      .to(scene.querySelector('h2'), { opacity:1, duration:.6 }, .25)
      .from(scene.querySelector('h2'), { y:24 }, '<')
      .to(scene.querySelector('.scene-text'), { opacity:1, duration:.6 }, .45)
      .from(scene.querySelector('.scene-text'), { y:16 }, '<')
      .to(scene.querySelectorAll('.character-figure'), { opacity:1, stagger:.2, duration:.6 }, .5)
      .from(scene.querySelectorAll('.character-figure'), { y:40, stagger:.2 }, '<')
      .to(scene.querySelector('.dialogue-box'), { opacity:1, y:0, duration:.6 }, .9);

    ScrollTrigger.create({
      trigger: scene,
      start: 'top center',
      end: 'bottom center',
      onEnter: () => setActiveChapterDot(ch.id),
      onEnterBack: () => setActiveChapterDot(ch.id)
    });
  });
}

function setActiveChapterDot(chapterId){
  $$('.chapter-dot').forEach(d => d.removeAttribute('aria-current'));
  const active = $(`.chapter-dot[data-chapter="${chapterId}"]`);
  if(active) active.setAttribute('aria-current','true');
}

const RING_CIRCUMFERENCE = 2 * Math.PI * 42;

function markChapterComplete(book, chapterId, index){
  const bp = store.progress[book.id];
  if(bp.chapters[chapterId]) return;
  bp.chapters[chapterId] = true;
  saveProgress(store.progress);
  updateProgressUI(book);
  const dot = $(`.chapter-dot[data-chapter="${chapterId}"]`);
  if(dot) dot.classList.add('complete');
  showAchievement('Chapter ' + (index+1) + ' complete — "' + book.chapters[index].title + '"');
}

function updateProgressUI(book){
  const bp = store.progress[book.id];
  const total = book.chapters.length;
  const done = Object.keys(bp.chapters).filter(k => bp.chapters[k]).length;
  const pct = total ? Math.round((done/total)*100) : 0;
  const offset = RING_CIRCUMFERENCE * (1 - pct/100);
  ringFill.style.strokeDasharray = RING_CIRCUMFERENCE;
  ringFill.style.strokeDashoffset = offset;
  progressPct.textContent = pct + '%';
}

function showAchievement(text){
  achText.textContent = text;
  achievementPopup.classList.add('show');
  dialogueLive.textContent = text;
  clearTimeout(showAchievement._t);
  showAchievement._t = setTimeout(() => achievementPopup.classList.remove('show'), 3600);
}

if(window.gsap && window.ScrollTrigger){ gsap.registerPlugin(ScrollTrigger); }

})();
