const element = id => document.getElementById(id);
const message = element('message');
const link = element('link');
const code = element('code');

function showStats(active) {
  element('dashboard').hidden = !active;
  element('shortener').hidden = active;
  element('statsTab').setAttribute('aria-pressed', active);
  element('shortenTab').setAttribute('aria-pressed', !active);
  message.textContent = '';
}

element('shortenTab').onclick = () => showStats(false);
element('statsTab').onclick = () => showStats(true);
element('inspect').onclick = () => {
  showStats(true);
  element('search').requestSubmit();
};

async function request(form, path, options, render) {
  const button = form.querySelector('button');
  button.disabled = true;
  message.textContent = '';
  try {
    const response = await fetch(path, options);
    const data = await response.json();
    if (response.ok) render(data);
    else message.textContent = data.error;
  } catch {
    message.textContent = 'No se pudo completar la solicitud. Inténtalo de nuevo.';
  } finally {
    button.disabled = false;
  }
}

element('create').onsubmit = event => {
  event.preventDefault();
  element('result').hidden = true;
  const alias = element('alias').value;
  request(event.target, '/api/shorten', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: element('url').value, alias: alias || undefined })
  }, data => {
    link.href = link.textContent = data.shortUrl;
    code.value = data.code;
    element('report').hidden = true;
    element('result').hidden = false;
  });
};

element('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(link.href);
    message.textContent = 'Enlace copiado';
  } catch {
    message.textContent = 'Selecciona el enlace para copiarlo manualmente.';
  }
};

const colors = ['#167b65', '#55d6aa', '#6b71de', '#f4b655', '#ea779c'];
function renderStats(data) {
  element('report').hidden = false;
  element('total').textContent = data.total;
  element('target').textContent = data.url;
  element('empty').hidden = data.total > 0;
  element('devices').hidden = !data.total;
  for (const id of ['days', 'devices']) Chart.getChart(id)?.destroy();
  new Chart(element('days'), {
    type: 'bar',
    data: {
      labels: data.byDay.map(day => day.date.slice(5).split('-').reverse().join('/')),
      datasets: [{ data: data.byDay.map(day => day.clicks), backgroundColor: colors[0], borderRadius: 6 }]
    },
    options: { plugins: { legend: { display: false } }, scales: { y: { ticks: { precision: 0 } } } }
  });
  const names = { mobile: 'Móvil', desktop: 'Ordenador', tablet: 'Tableta', unknown: 'Desconocido' };
  if (data.total) new Chart(element('devices'), {
    type: 'doughnut',
    data: {
      labels: data.byDevice.map(item => (names[item.device] || item.device) + ' · ' + item.clicks),
      datasets: [{ data: data.byDevice.map(item => item.clicks), backgroundColor: colors }]
    },
    options: { aspectRatio: 1.8, plugins: { legend: { position: 'right' } } }
  });
}

element('search').onsubmit = event => {
  event.preventDefault();
  element('report').hidden = true;
  const value = code.value.trim();
  const id = URL.parse(value)?.pathname.split('/').filter(Boolean).pop() || value;
  if (!/^[a-z0-9_-]{1,48}$/i.test(id)) {
    message.textContent = 'Introduce un código válido.';
    return;
  }
  request(event.target, '/api/stats/' + id, {}, renderStats);
};
