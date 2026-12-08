// Общий движок теста (браузер): лендинг, вопросы по одному на экран, шаг с почтой, результат.
// Вопросы, подсчёт и тексты лежат в lib/content.js, вид результата задаётся в index.html через hooks.
// Файл одинаковый во всех тестах HR Mind с рассылкой, правки лучше переносить во все репозитории.

export function createTest({ content, hooks, settings = {} }) {
  const { CONFIG, SCALE, ITEMS, N, score, buildResult, decodeResult, typo } = content;
  const SET = {
    EMAIL_GATE: true, // true: почту просим до результата. false: результат сразу, почта по желанию
    API_URL: 'api/subscribe', // относительный адрес: сайт живёт в подпапке hr-mind.com/tests/...
    PREVIEW: !!window.__PREVIEW__,
    ...settings,
  };

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const landing = $('#landing');
  const app = $('#app');
  const screenEl = $('#screen');
  const pbar = $('#pbar');
  const countEl = $('#count');
  const nav = $('#nav');
  const topCta = $('#top-cta');
  const topBar = $('#top');
  $$('.brand-name').forEach((el) => { el.textContent = CONFIG.brand; });
  if ($('#year')) $('#year').textContent = new Date().getFullYear();

  // history может быть недоступна в песочнице превью
  const hist = (method, state, url) => { try { history[method](state, '', url); } catch {} };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, [one, few, many]) => {
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? few : many;
  };

  // ---------- хранилище ----------
  const KEY = `${CONFIG.storeKey}:v1`;
  const SUB_KEY = `${CONFIG.storeKey}:sub`;
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} },
  };
  const valid = (v) => Number.isInteger(v) && v >= 0 && v < SCALE.options.length;
  const fresh = () => ({ answers: Array(N).fill(null), idx: 0 });
  let S = (() => {
    const s = store.get(KEY);
    if (s && Array.isArray(s.answers) && s.answers.length === N) {
      s.answers = s.answers.map((a) => (valid(a) ? a : null));
      s.idx = Math.min(Math.max(0, s.idx | 0), N - 1);
      return s;
    }
    return fresh();
  })();
  const save = () => store.set(KEY, { answers: S.answers, idx: S.idx });
  const done = () => S.answers.filter((a) => a !== null).length;

  // ---------- лендинг ----------
  function renderResume() {
    const box = $('#resume');
    const n = done();
    if (n > 0 && n < N) {
      box.hidden = false;
      box.innerHTML = `<span class="bar"><i style="width:${Math.round((n / N) * 100)}%"></i></span>
        <span>Пройдено ${n} з ${N}.</span>
        <button class="text-btn" type="button" id="resume-btn">Продовжити</button>
        <button class="text-btn" type="button" id="reset-btn">Почати заново</button>`;
      $('#resume-btn').onclick = () => startTest(false);
      $('#reset-btn').onclick = () => { S = fresh(); save(); startTest(true); };
      $$('[data-start]').forEach((b) => { b.textContent = 'Продовжити тест'; });
    } else {
      box.hidden = true;
      $$('[data-start]').forEach((b) => { b.textContent = 'Пройти тест'; });
    }
  }
  renderResume();
  window.addEventListener('scroll', () => { topBar.classList.toggle('scrolled', window.scrollY > 8); }, { passive: true });

  // ---------- режимы страницы ----------
  let mode = 'landing';
  function setMode(m) {
    mode = m;
    const inApp = m !== 'landing';
    landing.hidden = inApp;
    app.hidden = !inApp;
    nav.hidden = inApp;
    topCta.hidden = inApp;
    countEl.hidden = m !== 'test';
    pbar.hidden = m !== 'test';
    window.scrollTo({ top: 0 });
  }
  function show(html, anim = true) {
    screenEl.innerHTML = `<section class="screen${anim ? ' anim' : ''}">${html}</section>`;
  }
  function goLanding() {
    hist('replaceState', null, location.pathname);
    setMode('landing');
    renderResume();
  }

  $$('[data-start]').forEach((b) => b.addEventListener('click', () => startTest(false)));
  $('#home-link').addEventListener('click', (e) => { e.preventDefault(); goLanding(); });
  window.addEventListener('popstate', () => {
    const st = history.state;
    if (st && st.view === 'test') { setMode('test'); renderItem(); }
    else if (!new URLSearchParams(location.search).get('r')) goLanding();
  });

  function startTest(skipIntro) {
    hist('pushState', { view: 'test' }, location.pathname + '#test');
    setMode('test');
    if (done() === 0 && !skipIntro) return renderIntro();
    if (done() === 0) { S.idx = 0; return renderItem(); }
    const firstEmpty = S.answers.findIndex((a) => a === null);
    S.idx = firstEmpty === -1 ? N - 1 : firstEmpty;
    renderItem();
  }

  // ---------- инструкция ----------
  function optHTML(label, n, on, demo = false) {
    const dots = SCALE.dots === false ? '' : `<span class="dots" aria-hidden="true">${SCALE.options.map((_, k) => `<i class="${k <= n ? 'f' : ''}"></i>`).join('')}</span>`;
    const tag = demo ? 'div' : 'button';
    return `<${tag} ${demo ? '' : `type="button" data-v="${n}" aria-pressed="${on}"`} class="opt${on ? ' on' : ''}"><span class="key">${n + 1}</span><span class="txt">${esc(label)}</span>${dots}</${tag}>`;
  }
  function renderIntro() {
    countEl.textContent = '';
    window.scrollTo({ top: 0 });
    drawProgress();
    const it = hooks.introExample || ITEMS[0];
    show(`<div class="intro">
      <h2>Як проходити тест</h2>
      <p>${hooks.introText}</p>
      <div class="demo" aria-hidden="true">
        ${it.pre || SCALE.pre ? `<p style="color:var(--muted);font-size:15px">${esc(it.pre || SCALE.pre)}</p>` : ''}
        <p class="ask">${esc(it.text)}</p>
        ${SCALE.options.map((o, n) => optHTML(o, n, n === (hooks.introPick ?? 3), true)).join('')}
      </div>
      <ul class="steps">${hooks.introSteps.map((s) => `<li>${s}</li>`).join('')}</ul>
      <button class="btn" type="button" id="go">Почати</button>
    </div>`);
    $('#go').onclick = () => { S.idx = 0; renderItem(); };
  }

  // ---------- вопрос ----------
  function drawProgress() {
    pbar.innerHTML = `<div><i style="width:${(done() / N) * 100}%"></i></div>`;
  }

  let advanceTimer = null;
  function renderItem(anim = true) {
    clearTimeout(advanceTimer);
    const i = S.idx;
    const it = ITEMS[i];
    const v = S.answers[i];
    countEl.textContent = `${i + 1} з ${N}`;
    drawProgress();
    if (anim) window.scrollTo({ top: 0 });
    show(`<div class="q">
      ${it.chip ? `<span class="chip">${esc(it.chip)}</span>` : ''}
      <p class="pre">${esc(it.pre || SCALE.pre || '')}</p>
      <h2 class="ask" id="ask">${esc(it.text)}</h2>
      <div class="opts" role="group" aria-labelledby="ask">
        ${SCALE.options.map((o, n) => optHTML(o, n, v === n)).join('')}
      </div>
      <div class="q-foot">
        <button class="text-btn" type="button" id="prev">Назад</button>
        <span class="kbd">Можна відповідати клавішами 1-${SCALE.options.length}</span>
        <button class="btn line small" type="button" id="next" ${v !== null ? '' : 'disabled'}>${i === N - 1 ? 'Завершити' : 'Далі'}</button>
      </div>
    </div>`, anim);
    $$('.opt', screenEl).forEach((b) => b.addEventListener('click', () => choose(Number(b.dataset.v))));
    $('#next').onclick = next;
    $('#prev').onclick = back;
  }

  function choose(v) {
    if (!valid(v)) return;
    S.answers[S.idx] = v;
    save();
    renderItem(false);
    advanceTimer = setTimeout(next, 260);
  }
  function next() {
    clearTimeout(advanceTimer);
    if (S.answers[S.idx] === null) return;
    if (S.idx < N - 1) { S.idx += 1; save(); return renderItem(); }
    const firstEmpty = S.answers.findIndex((a) => a === null);
    if (firstEmpty !== -1) { S.idx = firstEmpty; save(); return renderItem(); }
    finish();
  }
  function back() {
    clearTimeout(advanceTimer);
    if (S.idx > 0) { S.idx -= 1; save(); renderItem(); }
    else if (history.state && history.state.view === 'test') history.back();
    else goLanding();
  }

  document.addEventListener('keydown', (e) => {
    if (mode !== 'test' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!$('.opts', screenEl) || e.target.matches('input, textarea')) return;
    const n = Number(e.key);
    if (n >= 1 && n <= SCALE.options.length) { e.preventDefault(); choose(n - 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'Backspace') { e.preventDefault(); back(); }
    else if ((e.key === 'ArrowRight' || e.key === 'Enter') && S.answers[S.idx] !== null) { e.preventDefault(); next(); }
  });

  // ---------- завершение ----------
  function clearProgress() { store.del(KEY); S = fresh(); }
  function finish() {
    const r = buildResult(score(S.answers));
    // Ответы стираем только после показа результата: если человек уйдёт с шага с почтой, ничего не потеряется
    if (SET.EMAIL_GATE && store.get(SUB_KEY) !== r.code) return renderGate(r);
    clearProgress();
    openResult(r);
  }
  function openResult(r, banner = null) {
    hist('replaceState', { view: 'result' }, `${location.pathname}?r=${r.code}`);
    setMode('result');
    renderResult(r, banner);
  }

  // ---------- почти готово ----------
  const seriesHTML = () => `<ul class="mini-series">${hooks.series.map((s, k) => `<li><i>${k + 1}</i><div><b>${esc(s.when)}</b><span>${esc(s.text)}</span></div></li>`).join('')}</ul>`;
  function formHTML(label) {
    return `<form class="form" id="form" novalidate>
      <input class="field" name="name" autocomplete="given-name" placeholder="Ім’я (необов’язково)" maxlength="60">
      <input class="field" name="email" type="email" autocomplete="email" inputmode="email" placeholder="Ваш email" maxlength="254" required>
      <label class="consent"><input type="checkbox" name="consent"><span>${esc(hooks.consent)}</span></label>
      <div class="hp" aria-hidden="true"><label>Сайт <input name="website" tabindex="-1" autocomplete="off"></label></div>
      <button class="btn" type="submit" id="send">${label}</button>
      <p class="msg" id="msg" role="status"></p>
    </form>`;
  }
  function renderGate(r) {
    hist('replaceState', { view: 'gate' }, location.pathname + '#gate');
    setMode('gate');
    show(`<div class="gate">
      <div>
        <h2>Майже готово</h2>
        <p class="lead">${esc(hooks.gateLead)}</p>
        ${formHTML('Показати результат')}
      </div>
      <aside class="gate-side"><h3>Що прийде на пошту</h3>${seriesHTML()}</aside>
    </div>`);
    bindForm(r, (email) => { clearProgress(); openResult(r, { email }); });
    setTimeout(() => $('#form [name=email]')?.focus({ preventScroll: true }), 50);
  }
  function bindForm(r, onSuccess) {
    const form = $('#form');
    const msg = $('#msg');
    const btn = $('#send');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      msg.className = 'msg'; msg.textContent = '';
      const email = form.email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        msg.className = 'msg err'; msg.textContent = 'Перевірте адресу пошти, схоже, в ній помилка.'; form.email.focus(); return;
      }
      if (!form.consent.checked) {
        msg.className = 'msg err'; msg.textContent = 'Позначте згоду, щоб ми могли надіслати листи.'; return;
      }
      if (SET.PREVIEW) { store.set(SUB_KEY, r.code); return onSuccess(email, true); }
      btn.disabled = true;
      const label = btn.textContent;
      btn.textContent = 'Надсилаємо...';
      try {
        const res = await fetch(SET.API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, name: form.name.value.trim(), code: r.code, consent: true, website: form.website.value }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Лист не надіслався. Спробуйте ще раз за хвилину.');
        store.set(SUB_KEY, r.code);
        onSuccess(email, false);
      } catch (err) {
        msg.className = 'msg err';
        msg.textContent = err.message === 'Failed to fetch' ? 'Немає зв’язку з сервером. Перевірте інтернет і спробуйте ще раз.' : err.message;
        btn.disabled = false; btn.textContent = label;
      }
    });
  }

  // ---------- результат ----------
  function sentHTML(email, preview, again = false) {
    return `<div class="sent">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="17" fill="#3E8E63"/><path d="M10 17.5l4.6 4.6L24 12.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <div>${preview
        ? '<b>Це прев’ю, листи не надсилаються</b><p>На опублікованому сайті результат і розбір підуть на вказану пошту через Resend.</p>'
        : again
          ? '<b>Розбір уже надіслано вам на пошту</b><p>Якщо листа немає, загляньте в «Промоакції» або «Спам».</p>'
          : `<b>Результат надіслано${email ? ` на ${esc(email)}` : ''}</b><p>Лист прийде протягом хвилини. Якщо його немає, загляньте в «Промоакції» або «Спам». Наступний лист прийде через 2 дні.</p>`}
      </div>
    </div>`;
  }

  function renderResult(r, banner) {
    const subbed = store.get(SUB_KEY) === r.code;
    show(`<div class="res">
      ${hooks.resultTop(r)}
      ${banner ? `<div style="margin-bottom:32px">${sentHTML(banner.email, SET.PREVIEW)}</div>` : ''}
      ${hooks.resultBody(r)}
      ${banner ? '' : `<section class="r-sec">
        ${subbed ? sentHTML('', false, true) : `<div class="mailbox">
          <div><h2>${esc(hooks.mailbox.title)}</h2><p>${esc(hooks.mailbox.text)}</p></div>
          <div id="mail-slot">${formHTML('Отримати розбір')}</div>
        </div>`}
      </section>`}
      <section class="r-sec">
        <div class="res-actions">
          ${SET.PREVIEW ? '' : '<button class="btn" type="button" id="copy">Скопіювати посилання на результат</button>'}
          <button class="btn line" type="button" id="again">Пройти заново</button>
          <span class="msg ok" id="copy-msg" role="status"></span>
        </div>
        <p class="small-print">${hooks.smallPrint}</p>
      </section>
    </div>`);

    requestAnimationFrame(() => requestAnimationFrame(() => {
      $$('[data-w]', screenEl).forEach((el) => { el.style.width = el.dataset.w + '%'; });
      hooks.afterResult?.(r, screenEl);
    }));
    if (!subbed && !banner) bindForm(r, (email, preview) => {
      $('#mail-slot').innerHTML = sentHTML(email, preview).replace('class="sent"', 'class="sent" style="background:#fff"');
    });
    if ($('#copy')) $('#copy').onclick = async () => {
      const url = `${location.origin}${location.pathname}?r=${r.code}`;
      const msg = $('#copy-msg');
      try { await navigator.clipboard.writeText(url); msg.textContent = 'Посилання скопійовано'; }
      catch { msg.textContent = url; }
    };
    $('#again').onclick = () => { S = fresh(); save(); startTest(true); };
  }

  // ---------- запуск ----------
  (function boot() {
    const code = new URLSearchParams(location.search).get('r');
    const s = code && decodeResult(code);
    if (s) return openResult(buildResult(s));
    if (location.hash === '#test' && done() > 0) { hist('replaceState', { view: 'test' }, location.pathname + '#test'); setMode('test'); return renderItem(); }
    if (location.hash === '#test' || location.hash === '#gate') hist('replaceState', null, location.pathname);
  })();

  // ---------- короткие слова ----------
  // Весь текст на странице (и тот, что появляется позже) проходит через typo():
  // слова из 1-3 букв приклеиваются к следующему слову и не висят в конце строки.
  (function keepShortWords() {
    const SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|CODE|PRE)$/;
    const fix = (n) => {
      if (!n.parentNode || SKIP.test(n.parentNode.nodeName)) return;
      const v = typo(n.nodeValue);
      if (v !== n.nodeValue) n.nodeValue = v;
    };
    const walk = (root) => {
      if (root.nodeType === 3) return fix(root);
      if (root.nodeType !== 1 || SKIP.test(root.nodeName)) return;
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const list = [];
      while (w.nextNode()) list.push(w.currentNode);
      list.forEach(fix);
    };
    walk(document.body);
    if (document.title) document.title = typo(document.title);
    new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'characterData') fix(m.target);
        else m.addedNodes.forEach(walk);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  })();

  return { esc, plural };
}
