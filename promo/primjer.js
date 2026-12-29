(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const menu = byId('meni');
  const toggle = byId('menuBtn');
  const narrow = window.matchMedia('(max-width:930px)');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('open', open);
  }
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const open = !menu.classList.contains('open');
    setMenu(open);
    if (open) menu.querySelector('a')?.focus({preventScroll:true});
  });
  document.addEventListener('click', e => {
    if (menu.classList.contains('open') && !toggle.contains(e.target) && !menu.contains(e.target)) {
      setMenu(false);
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      setMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (menu.classList.contains('open') && !menu.contains(e.target) && !toggle.contains(e.target)) {
      setMenu(false);
    }
  });
  narrow.addEventListener?.('change', () => setMenu(false));

  // Izvor: public/data/quran_bs.dat, surahs[0].ayahs[].ar
  const verses = [
    "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ",
    "ٱلۡحَمۡدُ لِلَّهِ رَبِّ ٱلۡعَٰلَمِينَ",
    "ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ",
    "مَٰلِكِ يَوۡمِ ٱلدِّينِ",
    "إِيَّاكَ نَعۡبُدُ وَإِيَّاكَ نَسۡتَعِينُ",
    "ٱهۡدِنَا ٱلصِّرَٰطَ ٱلۡمُسۡتَقِيمَ",
    "صِرَٰطَ ٱلَّذِينَ أَنۡعَمۡتَ عَلَيۡهِمۡ غَيۡرِ ٱلۡمَغۡضُوبِ عَلَيۡهِمۡ وَلَا ٱلضَّآلِّينَ"
  ];
  const prev = byId('prev');
  const next = byId('next');
  const reveal = byId('reveal');
  const line = byId('arabic');
  let verse = 0;
  let shown = 1;

  function draw(isRevealStep) {
    const words = verses[verse].split(' ');
    const parts = document.createDocumentFragment();
    words.forEach((word, index) => {
      if (index) parts.append(' ');
      if (index < shown) {
        if (isRevealStep && index === shown - 1) {
          const fresh = document.createElement('span');
          fresh.className = 'word-new';
          fresh.textContent = word;
          parts.append(fresh);
        } else {
          parts.append(word);
        }
      } else {
        const blank = document.createElement('span');
        blank.className = 'blank';
        blank.setAttribute('aria-hidden', 'true');
        // Zadrži širinu riječi da dugmad ne skaču pri otkrivanju.
        const hidden = document.createElement('span');
        hidden.style.visibility = 'hidden';
        hidden.textContent = word;
        blank.append(hidden);
        parts.append(blank);
      }
    });
    line.replaceChildren(parts);
    byId('count').textContent = 'Ajet ' + (verse + 1) + ' od ' + verses.length;
    reveal.textContent = shown === words.length ? 'Ponovi ajet' : 'Otkrij riječ';
    prev.disabled = verse === 0;
    next.disabled = verse === verses.length - 1;
  }

  function revealNext() {
    const total = verses[verse].split(' ').length;
    if (shown >= total) {
      shown = 1;
      draw(false);
    } else {
      shown += 1;
      draw(true);
    }
  }

  function changeVerse(step) {
    const target = Math.max(0, Math.min(verses.length - 1, verse + step));
    if (target === verse) return;
    verse = target;
    shown = 1;
    draw(false);
    if (prev.disabled || next.disabled) reveal.focus({preventScroll:true});
  }

  prev.addEventListener('click', () => changeVerse(-1));
  next.addEventListener('click', () => changeVerse(1));
  reveal.addEventListener('click', revealNext);
  line.addEventListener('click', e => {
    if (e.target.closest('.blank')) revealNext();
  });
  draw(false);
  document.querySelector('.verse-tools').hidden = false;
})();
