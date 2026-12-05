(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.add('js');
  $('#year').textContent = new Date().getFullYear();

  // Mobile menu
  const burger = $('.burger'), menu = $('.nav nav');
  const setMenu = open => { menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });

  // Scroll reveal
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }));
  const reveal = el => io.observe(el);
  $$('.reveal').forEach(reveal);

  // Form validation
  function validate(form) {
    let first = null;
    $$('input:not(.hp),textarea', form).forEach(f => {
      f.value = f.value.trim();
      f.parentElement.querySelector('.err')?.remove();
      const ok = f.checkValidity();
      f.setAttribute('aria-invalid', !ok);
      if (!ok) {
        const m = document.createElement('span');
        m.className = 'err';
        m.textContent = f.validity.valueMissing ? 'This field is required.' : (f.dataset.msg || f.validationMessage);
        f.after(m);
        first ||= f;
      }
    });
    first?.focus();
    return !first;
  }

  async function send(url, data) {
    const res = await fetch(url, { method: 'POST', body: new URLSearchParams(data) });
    const json = await res.json();
    if (!res.ok || !json.ok) throw new Error(json.error || 'failed');
  }

  function setStatus(el, text, bad, mail) {
    el.textContent = text;
    el.classList.toggle('bad', !!bad);
    if (mail) {
      const a = document.createElement('a');
      a.href = 'mailto:support@bsmarket.shop?subject=' + encodeURIComponent(mail.subject) + '&body=' + encodeURIComponent(mail.body);
      a.textContent = ' Send it by email instead.';
      el.append(a);
    }
  }
  const asText = d => Object.entries(d).filter(([k]) => k !== 'website').map(([k, v]) => k + ': ' + v).join('\n');

  const contact = $('#contactForm');
  contact?.addEventListener('submit', async e => {
    e.preventDefault();
    if (!validate(contact)) return;
    const data = Object.fromEntries(new FormData(contact)), st = $('.status', contact), btn = $('button', contact);
    btn.disabled = true;
    try { await send('contact.php', data); contact.reset(); setStatus(st, 'Thank you! Your message has been sent.'); }
    catch { setStatus(st, 'Your message could not be sent.', true, { subject: 'Website enquiry', body: asText(data) }); }
    btn.disabled = false;
  });

  // Shop
  const grid = $('#bookGrid');
  if (!grid) return;
  const dlg = $('#pay'), buyer = $('#buyer'), step = $('#payStep'), utrForm = $('#utrForm'), status = $('#payStatus');
  let catalog, order;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

  function bookCard(b) {
    const card = el('article', 'book glass reveal');
    card.dataset.type = b.type;
    card.id = 'book-' + b.id;
    const img = el('img'); img.src = `assets/covers/${b.id}.svg`; img.alt = b.title + ' — cover'; img.loading = 'lazy';
    const tag = el('div', 'tag'); tag.append(el('span', '', `${b.type} · ${b.pages} pages`), el('b', '', b.price ? '₹' + b.price : 'FREE'));
    const row = el('div', 'row');
    const read = el('button', 'btn ghost', b.price ? 'Preview' : 'Read free'); read.type = 'button'; read.dataset.read = b.id;
    img.dataset.read = b.id;
    row.append(read);
    if (b.price) { const buy = el('button', 'btn', 'Buy PDF'); buy.type = 'button'; buy.dataset.buy = b.id; row.append(buy); }
    card.append(img, el('h3', '', b.title), el('p', '', b.desc), tag, row);
    return card;
  }

  function coverflow(books) {
    const mid = (books.length - 1) / 2;
    books.forEach((b, i) => {
      const d = i - mid, btn = el('button'), img = el('img');
      img.src = `assets/covers/${b.id}.svg`; img.alt = b.title;
      btn.type = 'button'; btn.append(img);
      btn.style.zIndex = 10 - Math.abs(d);
      btn.style.transform = `perspective(900px) rotateY(${-d * 7}deg) scale(${1 - Math.abs(d) * .09})`;
      btn.dataset.read = b.id;
      btn.setAttribute('aria-label', 'Preview ' + b.title);
      $('#flow').append(btn);
    });
  }

  fetch('data/catalog.json').then(r => r.json()).then(c => {
    catalog = c;
    c.books.forEach(b => { const card = bookCard(b); grid.append(card); reveal(card); });
    coverflow(c.books);
    $('[data-price=course]').textContent = '₹' + c.course.price;
  }).catch(() => { grid.textContent = 'Books could not be loaded. Please refresh the page.'; });

  $$('.filters button').forEach(btn => btn.addEventListener('click', () => {
    $$('.filters button').forEach(b => b.classList.toggle('on', b === btn));
    $$('.book').forEach(c => { c.hidden = btn.dataset.f !== 'all' && c.dataset.type !== btn.dataset.f; });
  }));

  // On-site book reader
  const reader = $('#reader'), pageImg = $('#readImg');
  let book, page, total;
  const src = n => `assets/pages/${book.id}/${n}.jpg`;
  function show(n) {
    page = Math.min(Math.max(n, 1), total);
    pageImg.src = src(page);
    pageImg.alt = `${book.title} — page ${page}`;
    $('#pgNo').textContent = `${page} / ${total}`;
    $('#prevPg').disabled = page === 1;
    $('#nextPg').disabled = page === total;
    $('#readNote').textContent = book.price && page === total ? `Preview ends here. The full book has ${book.pages} pages.` : '';
    if (page < total) new Image().src = src(page + 1);
  }
  function openBook(id) {
    book = catalog.books.find(b => b.id === id);
    total = book.price ? 4 : book.pages;
    $('#readTitle').textContent = book.title;
    const actions = $('#readActions');
    actions.textContent = '';
    if (book.price) {
      const buy = el('button', 'btn', `Buy full PDF · ₹${book.price}`); buy.type = 'button'; buy.dataset.buy = book.id;
      actions.append(buy);
    } else {
      const dl = el('a', 'btn', 'Download free PDF'); dl.href = `assets/previews/${book.id}.pdf`; dl.download = '';
      actions.append(dl);
    }
    show(1);
    reader.showModal();
  }
  $('#prevPg').addEventListener('click', () => show(page - 1));
  $('#nextPg').addEventListener('click', () => show(page + 1));
  $('[data-close]', reader).addEventListener('click', () => reader.close());
  reader.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(page - 1); if (e.key === 'ArrowRight') show(page + 1); });
  let startX = null;
  pageImg.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
  pageImg.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - startX; if (Math.abs(dx) > 40) show(page + (dx < 0 ? 1 : -1)); });

  document.addEventListener('click', e => {
    const readId = e.target.closest('[data-read]')?.dataset.read;
    if (readId && catalog) return openBook(readId);
    const id = e.target.closest('[data-buy]')?.dataset.buy;
    if (!id || !catalog) return;
    if (reader.open) reader.close();
    const item = id === 'course' ? catalog.course : catalog.books.find(b => b.id === id);
    order = { item: item.id, title: item.title, amount: item.price, order: 'BSM' + Date.now().toString(36).toUpperCase() };
    $('#payItem').textContent = item.title;
    $('#payAmt').textContent = '₹' + item.price;
    buyer.hidden = false; step.hidden = true; utrForm.hidden = false; utrForm.reset();
    setStatus(status, '');
    dlg.showModal();
  });
  $('[data-close]', dlg).addEventListener('click', () => dlg.close());

  buyer.addEventListener('submit', e => {
    e.preventDefault();
    if (!validate(buyer)) return;
    Object.assign(order, Object.fromEntries(new FormData(buyer)));
    const { id, name } = catalog.upi;
    const link = `upi://pay?pa=${id}&pn=${encodeURIComponent(name)}&am=${order.amount.toFixed(2)}&cu=INR&tn=${order.order}`;
    const box = $('#qr'); box.textContent = '';
    if (window.QRCode) new QRCode(box, { text: link, width: 220, height: 220, correctLevel: QRCode.CorrectLevel.M });
    else box.textContent = 'QR could not load. Pay to the UPI ID below.';
    $('#upiId').textContent = id;
    $('#orderId').textContent = order.order;
    $('#upiLink').href = link;
    buyer.hidden = true; step.hidden = false;
  });

  $('#copyUpi').addEventListener('click', e => navigator.clipboard?.writeText(catalog.upi.id).then(() => { e.target.textContent = 'Copied'; }));

  utrForm.addEventListener('submit', async e => {
    e.preventDefault();
    if (!validate(utrForm)) return;
    const data = { ...order, ...Object.fromEntries(new FormData(utrForm)) }, btn = $('button', utrForm);
    btn.disabled = true;
    try {
      await send('order.php', data);
      utrForm.hidden = true;
      setStatus(status, `Received! Order ${order.order}. We will check the payment and email your access, normally within 24 hours.`);
    } catch {
      setStatus(status, 'We could not record your order. Keep your UTR safe.', true, { subject: 'Payment ' + order.order, body: asText(data) });
    }
    btn.disabled = false;
  });
})();
