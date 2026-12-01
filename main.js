/* =====================================================================
   PikaZapps — main.js
   Файл работает в двух режимах:
   • в браузере  — эффекты и интерактив страницы;
   • в Node.js   — `node main.js` поднимает статический сервер без зависимостей
                   (удобно для Termux + CloudPub). PORT=8080 HOST=0.0.0.0 по умолчанию.
   ===================================================================== */

if (typeof window === 'undefined') {
  /* ===================== NODE: статический сервер ===================== */
  const http = require('http');
  const fs = require('fs');
  const path = require('path');

  const ROOT = __dirname;
  const PORT = Number(process.env.PORT) || 8080;
  const HOST = process.env.HOST || '0.0.0.0';
  const TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.txt': 'text/plain; charset=utf-8',
    '.md': 'text/plain; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
  };

  const send = (res, code, text) => {
    res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(text);
  };

  http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method Not Allowed');

    let urlPath;
    try {
      urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      return send(res, 400, 'Bad Request');
    }
    if (urlPath.endsWith('/')) urlPath += 'index.html';

    // не отдаём скрытые файлы (.git и т.п.) и не выходим за пределы папки сайта
    if (urlPath.split('/').some((seg) => seg.startsWith('.'))) return send(res, 404, 'Not Found');
    const file = path.join(ROOT, path.normalize(urlPath));
    if (!file.startsWith(ROOT + path.sep)) return send(res, 403, 'Forbidden');

    fs.stat(file, (err, stat) => {
      if (err || !stat.isFile()) {
        // как на GitHub Pages: для несуществующего адреса отдаём свою страницу 404.html
        const page404 = path.join(ROOT, '404.html');
        return fs.readFile(page404, (e404, body) => {
          if (e404) return send(res, 404, 'Not Found');
          res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(req.method === 'HEAD' ? undefined : body);
        });
      }
      const ext = path.extname(file).toLowerCase();
      res.writeHead(200, {
        'Content-Type': TYPES[ext] || 'application/octet-stream',
        'Content-Length': stat.size,
        'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      });
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(file).pipe(res);
    });
  }).listen(PORT, HOST, () => {
    console.log(`[pikazapps] serving ${ROOT} → http://localhost:${PORT}`);
  });
} else {
  /* ===================== BROWSER ===================== */
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reducedMotion = () => motionQuery.matches;

  /* =================================================================
     НАСТРОЙКИ САЙТА — заполните, чтобы включить функции (пустое = выключено)
     ================================================================= */
  const SITE_CONFIG = {
    // Discord ID (число, не ник): Discord → Настройки → Расширенные → «Режим разработчика»,
    // затем ПКМ по своему профилю → «Копировать ID пользователя».
    // Для живого статуса нужно один раз зайти на сервер Lanyard: https://discord.gg/lanyard
    discordId: '566193867611701289',
    // «Луна» (idle) стоит постоянно — показываем её как «в сети»
    idleAsOnline: true,
    // Код GoatCounter (статистика без cookie): регистрация на goatcounter.com,
    // код — это поддомен, например 'pzapps' для https://pzapps.goatcounter.com
    goatcounter: 'pzapps',
    // Владелец репозиториев для живых данных на карточках проектов
    githubUser: 'P1KaChU337',
  };
  /** Вызвать cb, когда заставка закончилась (класс is-booted на <html>) */
  const whenBooted = (cb) => {
    const root = document.documentElement;
    if (root.classList.contains('is-booted')) return cb();
    const mo = new MutationObserver(() => {
      if (root.classList.contains('is-booted')) { mo.disconnect(); cb(); }
    });
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });
  };

  /* =================================================================
     Заставка «загрузка системы»
     Режим (полный / короткий / без заставки) выбирает inline-скрипт в <head>.
     Прогресс ждёт и реального (шрифты, hero-картинка, load), и минимального времени.
     ================================================================= */
  (() => {
    const root = document.documentElement;
    const boot = $('#boot');
    if (!boot || !root.classList.contains('boot-pending')) {
      root.classList.add('is-booted');
      return;
    }
    const fast = root.classList.contains('boot-fast');
    const MIN = fast ? 600 : 1900;   // мс: не короче
    const MAX = fast ? 2500 : 4500;  // мс: не дольше, даже если что-то грузится медленно
    const NICK = 'xSEnK0.sh';
    const GLYPHS = 'アイウエオカキクケコサシスセソ01#$%*+=?';
    const LOG = [
      [6, 'old-phone: retired with honors'],
      [20, 'resolving www.pzapps.uz'],
      [36, 'git push origin main'],
      [52, 'github pages: 200 ok'],
      [68, 'loading neon.css · fonts'],
      [84, 'decrypting xSEnK0.sh'],
      [100, 'welcome'],
    ];
    const fill = $('#boot-fill');
    const pct = $('#boot-pct');
    const status = $('#boot-status');
    const log = $('#boot-log');
    const title = $('#boot-title');
    $('#boot-clock').textContent = new Date().toLocaleTimeString('ru-RU');

    // реальная загрузка
    const heroImg = $('.hero__bg');
    const tasks = [
      document.fonts ? document.fonts.ready : Promise.resolve(),
      heroImg && !heroImg.complete
        ? new Promise((r) => { heroImg.addEventListener('load', r, { once: true }); heroImg.addEventListener('error', r, { once: true }); })
        : Promise.resolve(),
      document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => window.addEventListener('load', r, { once: true })),
    ];
    let loaded = 0;
    tasks.forEach((t) => t.then(() => { loaded++; }, () => { loaded++; }));

    const t0 = performance.now();
    let shown = 0, logIdx = 0, lastScramble = 0, skip = false, finished = false, raf = 0;

    const renderTitle = (revealed) => {
      title.textContent = '';
      for (let i = 0; i < NICK.length; i++) {
        if (i < revealed) { title.append(NICK[i]); continue; }
        const s = document.createElement('span');
        s.className = 's';
        s.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0];
        title.append(s);
      }
    };

    const addLog = (text) => {
      if (fast) return;
      const ok = document.createElement('span');
      ok.className = 'ok';
      ok.textContent = '[ ok ] ';
      log.append(ok, text + '\n');
    };

    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      title.textContent = NICK;
      fill.style.transform = 'scaleX(1)';
      pct.textContent = '100%';
      try { sessionStorage.setItem('pz-boot', '1'); } catch (e) {}
      boot.classList.add('is-leaving');
      // классы меняем одновременно, иначе контент «проскочит» без анимации;
      // задержка появления (пока половины разъезжаются) задана в CSS
      root.classList.remove('boot-pending');
      root.classList.add('is-booted');
      setTimeout(() => boot.remove(), 1400);
      window.removeEventListener('keydown', onSkip);
    };
    const onSkip = () => { skip = true; };
    boot.addEventListener('click', onSkip);
    window.addEventListener('keydown', onSkip);

    const frame = (now) => {
      const elapsed = now - t0;
      let target = Math.min(loaded / tasks.length, elapsed / MIN);
      if (elapsed > MAX || skip) target = 1;
      shown += (target - shown) * (skip ? 0.35 : 0.1);
      if (target === 1 && shown > 0.995) shown = 1;

      fill.style.transform = `scaleX(${shown.toFixed(4)})`;
      const p = Math.round(shown * 100);
      pct.textContent = `${String(p).padStart(3, '0')}%`;
      while (logIdx < LOG.length && p >= LOG[logIdx][0]) {
        status.textContent = LOG[logIdx][1];
        addLog(LOG[logIdx][1]);
        logIdx++;
      }
      if (now - lastScramble > 55) { // «расшифровка» ника не чаще ~18 раз в секунду
        lastScramble = now;
        renderTitle(Math.floor(shown * NICK.length));
      }
      if (shown === 1) { renderTitle(NICK.length); setTimeout(finish, skip || fast ? 60 : 260); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  })();

  /* ---------- Год в футере ---------- */
  $('#year').textContent = new Date().getFullYear();

  /* ---------- Бургер-меню ---------- */
  const burger = $('.burger');
  const nav = $('#nav');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.classList.toggle('is-open', open);
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  window.matchMedia('(min-width: 861px)').addEventListener('change', () => setMenu(false));

  /* ---------- Подсветка активного пункта меню ---------- */
  const navLinks = $$('.nav__link');
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const id = entry.target.id;
      navLinks.forEach((a) => {
        const active = a.getAttribute('href') === `#${id}`;
        a.classList.toggle('is-active', active);
        if (active) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach((s) => sectionObserver.observe(s));

  /* ---------- Появление при скролле ---------- */
  const revealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      // лёгкий stagger для соседних элементов одного списка
      const siblings = el.parentElement ? $$(':scope > .reveal', el.parentElement) : [];
      const idx = Math.max(0, siblings.indexOf(el));
      el.style.transitionDelay = `${Math.min(idx, 6) * 60}ms`;
      el.classList.add('is-visible');
      el.addEventListener('transitionend', () => { el.style.transitionDelay = ''; }, { once: true });
      obs.unobserve(el);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  $$('.reveal').forEach((el) => revealObserver.observe(el));

  /* ---------- Фильтр проектов ---------- */
  const filterBtns = $$('.filter__btn');
  const projects = $$('.proj');
  const emptyMsg = $('.projects__empty');
  filterBtns.forEach((btn) => {
    const f = btn.dataset.filter;
    const count = f === 'all' ? projects.length : projects.filter((p) => p.dataset.status === f).length;
    $('.filter__count', btn).textContent = count;
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => {
        b.classList.toggle('is-active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });
      let shown = 0;
      projects.forEach((p) => {
        const match = f === 'all' || p.dataset.status === f;
        p.classList.toggle('is-hidden', !match);
        if (match) { p.classList.add('is-visible'); shown++; }
      });
      emptyMsg.hidden = shown > 0;
    });
  });

  /* ---------- Плитка-слайд-шоу (аватар): кадры сменяются сами ---------- */
  $$('.tile--slides').forEach((tile) => {
    const slides = $$('.tile__slide', tile);
    const dots = $$('.tile__dots i', tile);
    const counter = $('.tile__count', tile);
    if (slides.length < 2) return;
    let i = 0, visible = false, hover = false;
    const set = (n) => {
      slides[i].classList.toggle('is-active', false);
      if (dots[i]) dots[i].classList.toggle('is-active', false);
      i = n % slides.length;
      slides[i].classList.toggle('is-active', true);
      if (dots[i]) dots[i].classList.toggle('is-active', true);
      if (counter) counter.textContent = `${String(i + 1).padStart(2, '0')}/${String(slides.length).padStart(2, '0')}`;
    };
    set(0);
    // листаем только когда плитка на экране, вкладка активна, курсор не над ней и нет reduced-motion
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { threshold: 0.25 }).observe(tile);
    tile.addEventListener('mouseenter', () => { hover = true; });
    tile.addEventListener('mouseleave', () => { hover = false; });
    setInterval(() => {
      if (visible && !hover && !document.hidden && !reducedMotion()) set(i + 1);
    }, 4200);
  });

  /* ---------- Галерея «Из жизни»: просмотр фото (lightbox) ---------- */
  (() => {
    const box = $('#lightbox');
    const links = $$('.bento--life .tile__link');
    if (!box || !links.length) return;
    const img = $('.lightbox__img', box);
    const count = $('.lightbox__count', box);
    const text = $('.lightbox__text', box);
    const btnPrev = $('.lightbox__btn--prev', box);
    const btnNext = $('.lightbox__btn--next', box);
    const btnClose = $('.lightbox__btn--close', box);
    // список фото: обычная плитка = одно фото, плитка-слайд-шоу = все её кадры подряд
    const items = [];
    const startOf = new Map(); // ссылка → индекс её первого фото в items
    links.forEach((a) => {
      startOf.set(a, items.length);
      const slides = a.hasAttribute('data-slides') ? $$('.tile__slide', a) : [];
      if (slides.length) {
        slides.forEach((im) => items.push({ src: im.dataset.full, caption: im.dataset.caption || '', alt: im.alt }));
      } else {
        items.push({ src: a.dataset.full || a.href, caption: a.dataset.caption || '', alt: $('img', a).alt });
      }
    });
    const pad = (n) => String(n).padStart(2, '0');
    let index = 0, opener = null;

    const preload = (i) => { const im = new Image(); im.src = items[(i + items.length) % items.length].src; };
    const show = (i) => {
      index = (i + items.length) % items.length;
      const it = items[index];
      img.classList.add('is-loading');
      const next = new Image();
      next.onload = next.onerror = () => {
        if (items[index] !== it) return; // уже перелистнули дальше
        img.src = it.src;
        img.alt = it.alt;
        img.classList.remove('is-loading');
      };
      next.src = it.src;
      count.textContent = `${pad(index + 1)} / ${pad(items.length)}`;
      text.textContent = it.caption;
      preload(index + 1); preload(index - 1);
    };
    const open = (i, from) => {
      opener = from;
      box.hidden = false;
      document.documentElement.classList.add('lightbox-open');
      requestAnimationFrame(() => box.classList.add('is-open'));
      show(i);
      btnClose.focus();
    };
    const close = () => {
      box.classList.remove('is-open');
      document.documentElement.classList.remove('lightbox-open');
      setTimeout(() => { box.hidden = true; img.removeAttribute('src'); }, reducedMotion() ? 0 : 250);
      if (opener) opener.focus();
    };

    links.forEach((a) => a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return; // открыть в новой вкладке — как обычно
      e.preventDefault();
      const active = $$('.tile__slide', a).findIndex((im) => im.classList.contains('is-active'));
      open(startOf.get(a) + Math.max(0, active), a);
    }));
    btnPrev.addEventListener('click', () => show(index - 1));
    btnNext.addEventListener('click', () => show(index + 1));
    btnClose.addEventListener('click', close);
    box.addEventListener('click', (e) => { if (e.target === box || e.target.classList.contains('lightbox__frame')) close(); });

    document.addEventListener('keydown', (e) => {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(index - 1);
      else if (e.key === 'ArrowRight') show(index + 1);
      else if (e.key === 'Tab') { // фокус не уходит из окна просмотра
        const f = [btnPrev, btnNext, btnClose];
        const k = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });

    // свайп на телефоне
    let sx = 0, sy = 0;
    box.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    box.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(index + (dx < 0 ? 1 : -1));
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close(); // смахнуть вниз — закрыть
    }, { passive: true });
  })();

  /* ---------- Живые данные GitHub на карточках проектов (без звёзд) ---------- */
  (() => {
    const cards = $$('.proj[data-repo]');
    if (!cards.length || !SITE_CONFIG.githubUser) return;
    const TTL = 6 * 60 * 60 * 1000; // кэш 6 ч: у GitHub лимит 60 запросов в час на посетителя
    const rtf = new Intl.RelativeTimeFormat('ru', { numeric: 'auto' });
    const ago = (iso) => {
      const diff = (new Date(iso) - Date.now()) / 1000;
      const steps = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
      for (const [unit, sec] of steps) if (Math.abs(diff) >= sec) return rtf.format(Math.trunc(diff / sec), unit);
      return 'только что';
    };
    const load = async (repo) => {
      const key = `pz-gh:${repo}`;
      try {
        const cached = JSON.parse(localStorage.getItem(key) || 'null');
        if (cached && Date.now() - cached.t < TTL) return cached.d;
      } catch (e) { /* localStorage может быть недоступен */ }
      const res = await fetch(`https://api.github.com/repos/${SITE_CONFIG.githubUser}/${repo}`, { headers: { Accept: 'application/vnd.github+json' } });
      if (!res.ok) throw new Error(res.status);
      const j = await res.json();
      const d = { pushed: j.pushed_at, lang: j.language };
      try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), d })); } catch (e) {}
      return d;
    };
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(async (e) => {
        if (!e.isIntersecting) return;
        obs.unobserve(e.target);
        try {
          const d = await load(e.target.dataset.repo);
          if (!d.pushed) return;
          const meta = $('.proj__meta', e.target);
          const live = document.createElement('span');
          live.className = 'proj__live';
          live.title = `Последний push: ${new Date(d.pushed).toLocaleString('ru-RU')}`;
          live.textContent = `обновлён ${ago(d.pushed)}${d.lang ? ` · ${d.lang}` : ''}`;
          meta.append(live);
        } catch (err) { /* нет сети или лимит GitHub — просто без живых данных */ }
      });
    }, { rootMargin: '200px' });
    cards.forEach((c) => io.observe(c));
  })();

  /* ---------- Копирование ника Discord ---------- */
  $$('.contact__copy').forEach((btn) => {
    const label = btn.textContent;
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
        const ta = document.createElement('textarea'); // запасной вариант для старых браузеров
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.append(ta); ta.select();
        try { ok = document.execCommand('copy'); } catch (e2) {}
        ta.remove();
      }
      btn.textContent = ok ? 'скопировано ✓' : 'не вышло';
      btn.classList.toggle('is-done', ok);
      setTimeout(() => { btn.textContent = label; btn.classList.toggle('is-done', false); }, 1800);
    });
  });

  /* ---------- Discord-статус через Lanyard ---------- */
  (() => {
    const id = SITE_CONFIG.discordId;
    if (!/^\d{15,21}$/.test(id)) return;
    const presence = $('.contact-item--discord .contact__presence');
    const discordLink = $('.contact-item--discord .contact__stretch');
    const hero = $('#hero-status');
    if (discordLink) discordLink.href = `https://discord.com/users/${id}`;
    const LABEL = { online: 'в сети', idle: 'отошёл', dnd: 'не беспокоить', offline: 'не в сети' };
    const activityText = (d) => {
      if (d.listening_to_spotify && d.spotify) return `слушает ${d.spotify.song} — ${d.spotify.artist}`;
      const act = (d.activities || []).find((a) => a.type === 0); // «Играет в …»
      if (act) return `играет в ${act.name}`;
      const custom = (d.activities || []).find((a) => a.type === 4 && a.state);
      return custom ? custom.state : '';
    };
    const render = (d) => {
      let st = d.discord_status || 'offline';
      if (st === 'idle' && SITE_CONFIG.idleAsOnline) st = 'online';
      const act = activityText(d);
      if (presence) {
        presence.hidden = false;
        presence.className = `contact__presence is-${st}`;
        presence.textContent = ` · ${LABEL[st] || st}${act ? ` · ${act}` : ''}`;
      }
      if (hero) {
        hero.dataset.status = st;
        $('.hero-status__text', hero).textContent = `${st}${act ? ` · ${act}` : ''}`;
      }
    };
    const poll = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`https://api.lanyard.rest/v1/users/${id}`);
        const j = await res.json();
        if (j.success) render(j.data);
      } catch (e) { /* Lanyard недоступен — оставляем как есть */ }
    };
    poll();
    setInterval(poll, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
  })();

  /* ---------- Статистика посещений (GoatCounter, без cookie) ---------- */
  (() => {
    const code = SITE_CONFIG.goatcounter;
    if (!/^[a-z0-9-]+$/i.test(code)) return;
    const base = `https://${code}.goatcounter.com`;
    const sc = document.createElement('script');
    sc.async = true;
    sc.src = 'https://gc.zgo.at/count.js';
    sc.dataset.goatcounter = `${base}/count`;
    document.head.append(sc);
    // счётчик визитов в футере (нужна галочка «Allow adding visitor counts on your website» в настройках GoatCounter)
    const out = $('#visits');
    if (!out) return;
    fetch(`${base}/counter/TOTAL.json`).then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (!j || !j.count) return;
      out.textContent = ` · визитов: ${String(j.count).trim()}`;
      out.hidden = false;
    }).catch(() => {});
  })();

  /* ---------- Кнопка «Наверх» ---------- */
  const toTop = $('.to-top');
  let ticking = false;
  const onScroll = () => {
    toTop.classList.toggle('is-visible', window.scrollY > window.innerHeight * 0.8);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();
  toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
    $('.header__logo').focus({ preventScroll: true });
  });

  /* =================================================================
     Matrix rain (canvas)
     ================================================================= */
  (() => {
    const canvas = $('#matrix');
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const KATAKANA = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン';
    const GLYPHS = KATAKANA + '0101010101' + '{}()[]<>=+-*/;$#&|';
    const WORDS = ['const', 'await', 'async', '=>', 'npm i', 'return', 'node', 'lua', 'bot.on', '</>', 'sudo', 'ping', 'ws://', '0x1F', 'git push', 'emit()', 'require', 'termux'];
    const COLORS = ['#7c3aed', '#8b5cf6', '#a855f7', '#9333ea', '#c026d3'];
    const HEAD = '#f0abfc';
    const BG = '#07050f';
    const FPS = 22;

    let w = 0, h = 0, size = 16, cols = [], raf = 0, last = 0;

    const pick = (s) => s[(Math.random() * s.length) | 0];
    const newCol = (spread) => ({
      y: spread ? -Math.random() * (h / size) * 1.2 : -Math.random() * 20,
      row: -1,
      speed: 0.35 + Math.random() * 0.65,
      word: Math.random() < 0.18 ? pick(WORDS) : null,
      wi: 0,
      color: pick(COLORS),
    });

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // адаптивное количество колонок: на маленьких экранах колонки реже
      size = w < 480 ? 18 : w < 1200 ? 17 : w < 2200 ? 18 : 22;
      const n = Math.ceil(w / size);
      cols = Array.from({ length: n }, (_, i) => cols[i] || newCol(true));
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, w, h);
      ctx.font = `${size - 2}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.textBaseline = 'top';
    }

    function step() {
      ctx.fillStyle = 'rgba(7, 5, 15, 0.14)';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        c.y += c.speed;
        const row = Math.floor(c.y);
        if (row === c.row) continue;
        c.row = row;
        if (row < 0) continue;

        let ch;
        if (c.word) {
          ch = c.word[c.wi++];
          if (c.wi >= c.word.length) c.word = null;
        } else {
          ch = pick(GLYPHS);
          if (Math.random() < 0.006) { c.word = pick(WORDS); c.wi = 0; }
        }
        ctx.fillStyle = Math.random() < 0.12 ? HEAD : c.color;
        ctx.fillText(ch, i * size, row * size);

        if (row * size > h && Math.random() > 0.97) cols[i] = newCol(false);
      }
    }

    function loop(t) {
      raf = requestAnimationFrame(loop);
      if (t - last < 1000 / FPS) return;
      last = t;
      step();
    }

    const start = () => {
      cancelAnimationFrame(raf);
      if (reducedMotion()) {
        // статичный кадр без анимации
        for (let k = 0; k < 90; k++) step();
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { resize(); start(); }, 150);
    });
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    motionQuery.addEventListener('change', start);

    resize();
    start();
  })();

  /* =================================================================
     Hero: печатающиеся сменяющиеся «роли» под ником
     ================================================================= */
  (() => {
    const el = $('#role');
    if (!el) return;
    const ROLES = [
      'пишу ботов для Discord и Telegram',
      'автоматизирую рутину',
      'хостил сайт на старом телефоне',
      'скриптую OpenComputers на Lua',
      'склеиваю API в одну систему',
    ];
    if (reducedMotion()) return; // остаётся первая фраза из HTML

    let i = 0, pos = ROLES[0].length, deleting = true, timer = 0;
    const tick = () => {
      if (document.hidden) { timer = setTimeout(tick, 500); return; }
      const word = ROLES[i];
      if (deleting) {
        pos--;
        el.textContent = word.slice(0, pos);
        if (pos === 0) { deleting = false; i = (i + 1) % ROLES.length; }
        timer = setTimeout(tick, 28);
      } else {
        const next = ROLES[i];
        pos++;
        el.textContent = next.slice(0, pos);
        if (pos === next.length) { deleting = true; timer = setTimeout(tick, 2600); return; }
        timer = setTimeout(tick, 45 + Math.random() * 50);
      }
    };
    whenBooted(() => { timer = setTimeout(tick, 2800); });
    motionQuery.addEventListener('change', () => {
      if (!reducedMotion()) return;
      clearTimeout(timer);
      el.textContent = ROLES[0];
    });
  })();

  /* ---------- Лёгкий параллакс фото-полос ---------- */
  (() => {
    const bands = $$('.band');
    if (!bands.length) return;
    const visible = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    });
    bands.forEach((b) => io.observe(b));
    let queued = false;
    const update = () => {
      queued = false;
      if (reducedMotion()) return;
      const vh = window.innerHeight;
      visible.forEach((b) => {
        const r = b.getBoundingClientRect();
        // -1..1: положение центра полосы относительно центра экрана
        const k = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
        b.style.setProperty('--py', `${(k * r.height * 0.1).toFixed(1)}px`);
      });
    };
    window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  })();

  /* ---------- Часы в шапке ---------- */
  (() => {
    const clock = $('#clock');
    if (!clock) return;
    const fmt = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const update = () => { clock.textContent = fmt.format(new Date()); };
    update();
    setInterval(() => { if (!document.hidden) update(); }, 1000);
  })();
}
