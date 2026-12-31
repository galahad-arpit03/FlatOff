(() => {
  const $ = (id) => document.getElementById(id);
  const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;

  // Live group price
  const slider = $('homes');
  if (slider) {
    const prices = window.FLATOFF_PRICES;
    let service = 'AC servicing';
    const windows = Array.from({ length: 24 }, (_, i) => {
      const w = document.createElement('i');
      w.style.order = 24 - i;
      $('tower').append(w);
      return w;
    });
    const paint = () => {
      const homes = Number(slider.value);
      const { solo, tiers } = prices[service];
      const steps = Object.entries(tiers).map(([min, price]) => ({ min: Number(min), price }));
      const now = steps.filter((t) => homes >= t.min).pop();
      const next = steps.find((t) => homes < t.min);
      windows.forEach((w, i) => w.classList.toggle('on', i < homes));
      $('price').textContent = rupees(now ? now.price : solo);
      $('solo').textContent = now ? rupees(solo) : '';
      $('count').textContent = `${homes} flat${homes === 1 ? '' : 's'}`;
      slider.setAttribute('aria-valuetext', `${homes} flats, ${rupees(now ? now.price : solo)} each`);
      const more = next && next.min - homes;
      $('hint').textContent = !next ? `Best price. Together you save ${rupees((solo - now.price) * homes)}.`
        : now ? `${more} more flat${more === 1 ? '' : 's'} and everyone pays ${rupees(next.price)}.`
          : `The group needs ${more} more flat${more === 1 ? '' : 's'} to go ahead at ${rupees(next.price)}.`;
      for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.name === service);
    };
    for (const name of Object.keys(prices)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.name = name;
      b.textContent = name.replace(' servicing', '');
      b.onclick = () => { service = name; paint(); };
      $('tabs').append(b);
    }
    slider.addEventListener('input', paint);
    paint();
  }

  // Contact form: opens a pre-written GitHub issue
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
