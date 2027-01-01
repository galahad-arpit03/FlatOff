(() => {
  const $ = (id) => document.getElementById(id);
  const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const prices = window.FLATOFF_PRICES;
  const tiersOf = (name) => Object.entries(prices[name].tiers).map(([min, price]) => ({ min: Number(min), price }));
  const priceAt = (name, homes) => tiersOf(name).filter((t) => homes >= t.min).pop()?.price;

  const serviceButtons = (box, onPick) => {
    for (const name of Object.keys(prices)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.name = name;
      b.textContent = name.replace(' servicing', '');
      b.onclick = () => onPick(name);
      box.append(b);
    }
    return (name) => { for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.name === name); };
  };

  // ---------- The building on the home page ----------
  const person = (x, hair, shirt) => `<g class="in"><circle cx="${x}" cy="43" r="6.5" fill="#8a4b2f"/><path d="M${x - 7} 42a7 7 0 0 1 14 0q-7-5-14 0z" fill="${hair}"/><path d="M${x - 11} 66q0-16 11-16t11 16z" fill="${shirt}"/></g>`;
  const curtain = (c) => `<path class="in" d="M24 22h12q-1 22-7 44h-5zM96 22H84q1 22 7 44h5z" fill="${c}"/>`;
  const extras = [
    () => person(50, '#1d1512', '#a8483a') + curtain('#fff0cf'),
    () => curtain('#e08a4a') + '<path d="M28 84v-6m7 6v-8m6 8v-5" stroke="#2c6b58" stroke-width="5" stroke-linecap="round"/>',
    () => person(70, '#55545a', '#23407e') + '<path d="M22 70h76" stroke="#0b1533"/><path d="M30 70h13v15H30z" fill="#c9d3ee"/><path d="M48 70h10v11H48z" fill="#e08a4a"/><path d="M78 70h14v17H78z" fill="#8fa3d6"/>',
    () => '<g class="in"><path d="M60 22v10" stroke="#0b1533" stroke-width="1.5"/><path d="M52 39a8 7 0 0 1 16 0z" fill="#a8483a"/></g>' + person(38, '#1d1512', '#23407e'),
    () => curtain('#f0a75a') + person(64, '#1d1512', '#7c3b52'),
    () => '<path d="M80 84q-3-12 4-20 8 8 4 20z" fill="#2c6b58"/>' + person(46, '#9a9aa0', '#fff'),
  ];
  const flatSvg = (i) => `<svg viewBox="0 0 120 104" aria-hidden="true"><path d="M0 0h120v104H0z" fill="${Math.floor(i / 2) % 2 ? '#0f1a3d' : '#121f47'}"/><path class="glass" d="M24 22h72v62H24z"/>${extras[(i * 5 + Math.floor(i / 6)) % 6]()}<path d="M24 22h72v62H24zM60 22v62" fill="none" stroke="#060c20" stroke-width="3"/><path d="M14 72h92M20 72v20m10-20v20m10-20v20m10-20v20m10-20v20m10-20v20m10-20v20m10-20v20m10-20v20" stroke="#8c9ac4" stroke-width="1.6"/><path d="M8 91h104v6H8z" fill="#34477f"/>${i % 3 === 1 ? '<path d="M99 30h19v15H99z" fill="#34477f" stroke="#8c9ac4" stroke-width="1.5"/><circle cx="108.5" cy="37.5" r="5" fill="none" stroke="#8c9ac4" stroke-width="1.5"/>' : ''}</svg>`;

  const slider = $('homes');
  if (slider) {
    let service = 'AC servicing';
    const order = [17, 9, 20, 3, 12, 22, 6, 15, 1, 19, 10, 5, 23, 13, 8, 0, 18, 11, 4, 21, 14, 2, 16, 7];
    let timer;
    const flats = order.map((_, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'flat'; b.tabIndex = -1; b.innerHTML = flatSvg(i);
      b.onclick = () => { stop(); b.classList.toggle('on'); slider.value = Math.max(1, flats.filter((f) => f.classList.contains('on')).length); label(); if (!flats.some((f) => f.classList.contains('on'))) b.classList.add('on'); };
      $('tower').append(b);
      return b;
    });
    const label = () => {
      const homes = Number(slider.value);
      const { solo } = prices[service];
      const now = priceAt(service, homes);
      const next = tiersOf(service).find((t) => homes < t.min);
      $('price').textContent = rupees(now ?? solo);
      $('solo').textContent = now ? rupees(solo) : '';
      $('count').textContent = plural(homes, 'flat');
      slider.setAttribute('aria-valuetext', `${plural(homes, 'flat')}, ${rupees(now ?? solo)} each`);
      const more = next && plural(next.min - homes, 'more flat');
      $('hint').textContent = !next ? `Best price. Together you save ${rupees((solo - now) * homes)}.`
        : now ? `${more} and everyone pays ${rupees(next.price)}.`
          : `The group needs ${more} to go ahead at ${rupees(next.price)}.`;
      mark(service);
    };
    const light = (n) => { slider.value = n; order.forEach((flat, i) => flats[flat].classList.toggle('on', i < n)); label(); };
    const stop = () => clearInterval(timer);
    const mark = serviceButtons($('tabs'), (name) => { stop(); service = name; label(); });
    slider.addEventListener('input', () => { stop(); light(Number(slider.value)); });
    const goal = Number(slider.value);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) light(goal);
    else { let n = 1; light(n); timer = setInterval(() => { light(++n); if (n >= goal) stop(); }, 130); }
  }

  // ---------- The phone beside the steps ----------
  const steps = document.querySelectorAll('.steps [data-shot]');
  const phone = document.querySelector('.how .phone');
  if (phone && 'IntersectionObserver' in window) {
    const show = (name) => phone.querySelectorAll('img').forEach((i) => { i.hidden = i.dataset.name !== name; });
    const seen = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) show(e.target.dataset.shot); }), { rootMargin: '-35% 0px -55%' });
    steps.forEach((x) => seen.observe(x));
  }

  // ---------- What a provider earns ----------
  const jobs = $('jobs');
  if (jobs) {
    let service = 'AC servicing';
    const paint = () => {
      const homes = Number(jobs.value);
      const bill = priceAt(service, homes) * homes;
      const minutes = prices[service].minutes * homes;
      const hours = Math.round(minutes / 6) / 10;
      $('jobcount').textContent = plural(homes, 'home');
      $('billed').textContent = rupees(bill);
      $('earned').textContent = rupees(Math.round(bill * 0.88));
      $('hours').textContent = plural(hours, 'hour');
      jobs.setAttribute('aria-valuetext', `${plural(homes, 'home')}, you keep ${$('earned').textContent}`);
      mark(service);
    };
    const mark = serviceButtons($('jobtabs'), (name) => { service = name; paint(); });
    jobs.addEventListener('input', paint);
    paint();
  }

  // ---------- Copy a message ----------
  const copy = $('copy');
  if (copy) copy.onclick = async () => {
    const text = [...document.querySelectorAll('#message p')].map((p) => p.textContent).join('\n\n');
    try { await navigator.clipboard.writeText(text); $('copied').textContent = 'Copied. Paste it into your group.'; } catch {
      getSelection().selectAllChildren($('message'));
      $('copied').textContent = 'The message is selected. Copy it from here.';
    }
  };

  // Close the phone menu after choosing a link on the same page
  document.querySelectorAll('.menu a').forEach((a) => a.addEventListener('click', () => { a.closest('details').open = false; }));

  // ---------- Contact form: opens a pre-written GitHub issue ----------
  const form = $('contact');
  if (form) {
    const titles = { society: 'FlatOff for my society', provider: 'Working with FlatOff', problem: 'Problem in the app', other: 'Question' };
    const topic = new URLSearchParams(location.search).get('topic');
    if (topic in titles) form.elements.topic.value = topic;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      const message = data.message.trim();
      const short = message.length < 10;
      $('err').textContent = short ? 'Write a little more, at least 10 characters.' : '';
      form.elements.message.setAttribute('aria-invalid', short);
      if (short) { form.elements.message.focus(); return; }
      const about = [data.name.trim() && `From: ${data.name.trim()}`, data.city.trim() && `City: ${data.city.trim()}`].filter(Boolean).join('\n');
      const query = new URLSearchParams({ title: titles[data.topic], body: about ? `${message}\n\n${about}` : message });
      const url = `https://github.com/galahad-arpit03/FlatOff/issues/new?${query}`;
      $('sent').textContent = 'GitHub is open in a new tab. Press the button there to post your message.';
      if (!window.open(url, '_blank')) location.href = url;
    });
  }
})();
