import { $, all, pressed, setPressed, signal } from './ui.mjs';

const amount = value => '$' + value.toLocaleString('es-MX', { maximumFractionDigits: 2 });
const prints = [
  ['court', 'El saque', 'Pelota amarilla sobre una cancha verde de tenis.', 220],
  ['track', 'La curva', 'Carriles de una pista de atletismo al tomar la curva.', 240],
  ['pool', 'La meta', 'Carriles azules de una alberca vistos desde arriba.', 260],
];

function gallery() {
  function show() {
    const favorites = pressed($('#saved-only'));
    let count = 0;
    for (const print of all('#prints article')) {
      print.hidden = favorites && !pressed($('.mui-chip', print));
      if (!print.hidden) count++;
    }
    $('#print-status').textContent = count ? (count === 1 ? '1 lámina' : count + ' láminas') + ' · Precios de ejemplo'
      : 'Aún no tienes favoritas. Desactiva el filtro para ver la serie completa.';
  }

  for (const [index, [symbol, name, alt, price]] of prints.entries()) {
    const print = $('#print').content.firstElementChild.cloneNode(true);
    print.dataset.milpaKey = symbol;
    $('use', print).setAttribute('href', '#' + symbol);
    $('h2', print).textContent = name;
    $('.mui-product-card__meta', print).textContent = 'Serie Las canchas · 0' + (index + 1) + ' / 03';
    const select = $('select', print);
    select.setAttribute('aria-label', 'Acabado de ' + name);
    const update = () => {
      $('.mui-price__amount', print).textContent = amount(price + Number(select.value));
    };
    select.addEventListener('change', () => {
      update();
      signal($('.mui-price', print));
    });
    update();
    const preview = $('.mui-btn', print);
    preview.setAttribute('aria-label', 'Ampliar ' + name);
    preview.addEventListener('click', () => {
      $('#print-name').textContent = name;
      $('#preview use').setAttribute('href', '#' + symbol);
      $('#print-description').textContent = alt;
      $('#print-price').textContent = select.selectedOptions[0].text + ' · ' + amount(price + Number(select.value)) + ' MXN';
      $('#preview').showModal();
    });
    const favorite = $('.mui-chip', print);
    favorite.setAttribute('aria-label', 'Favorita · ' + name);
    favorite.addEventListener('click', () => {
      setPressed(favorite, !pressed(favorite));
      show();
      if (print.hidden) $('#saved-only').focus();
    });
    $('#prints').append(print);
  }
  $('#saved-only').addEventListener('click', show);
  show();
}

function plans() {
  const offers = all('.mui-pricing__plan');
  function update(animate) {
    const annual = $('[name="billing"]:checked').value === 'year';
    let confirmed;
    for (const plan of offers) {
      const price = $('.mui-pricing__price', plan);
      const charge = Number(price.dataset.amount) * (annual ? 10 : 1);
      price.firstElementChild.textContent = amount(annual ? charge / 12 : charge);
      const terms = annual ? 'Un pago anual de ' + amount(charge) + ' MXN' : 'Cobro mensual';
      $('.mui-pricing__billing', price).textContent = terms;
      if (animate) signal(price);
      if (pressed($('.mui-btn', plan))) confirmed = $('.mui-pricing__name', plan).textContent
        + ' · ' + amount(charge) + ' MXN ' + (annual ? 'al año' : 'al mes');
    }
    $('#plan-status').textContent = confirmed ? 'Elegiste ' + confirmed + '. Simulación sin cargo.'
      : (annual ? 'Pago anual con dos meses de descuento.' : 'Pago mensual.') + ' Precios de ejemplo en pesos mexicanos.';
  }
  for (const input of all('[name="billing"]')) input.addEventListener('change', () => update(true));
  for (const offer of offers) $('.mui-btn', offer).addEventListener('click', event => {
    for (const btn of all('.mui-pricing__cta button')) setPressed(btn, event.currentTarget === btn);
    update(false);
  });
  update(false);
}

export function content() {
  for (const toggle of all('#saved-only, #save-story, #helpful')) {
    toggle.addEventListener('click', () => setPressed(toggle, !pressed(toggle)));
  }
  gallery();
  plans();
}
