const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const search = $('#search');

// 分頁切換
function route() {
  const id = location.hash.slice(1);
  const view = $$('.view').find(v => v.id === id) || $('#home');
  $$('.view').forEach(v => v.classList.toggle('active', v === view));
  $$('.tabs a').forEach(a => a.hash === '#' + view.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (search.value) { search.value = ''; filter(); }
  scrollTo(0, 0);
}
addEventListener('hashchange', route);

// 主視覺自動循環輪播（每 5 秒，可按箭頭或左右滑動）
const slider = $('.slider');
const slides = [...slider.querySelectorAll('img')];
let current = 0, slideTimer, startX = null;
function slide(dir) {
  const from = slides[current];
  current = (current + dir + slides.length) % slides.length;
  const to = slides[current];
  slides.forEach(s => { s.className = ''; s.style.transform = ''; });
  from.className = 'out';
  to.className = 'on';
  to.style.transform = `translateX(${dir * 100}%)`;
  to.offsetWidth; // 先套用起始位置，動畫才會播放
  from.classList.add('move');
  to.classList.add('move');
  from.style.transform = `translateX(${-dir * 100}%)`;
  to.style.transform = 'translateX(0)';
}
function autoplay() {
  clearInterval(slideTimer);
  slideTimer = setInterval(() => { if (!document.hidden) slide(1); }, 5000);
}
slider.querySelector('.prev').addEventListener('click', () => { slide(-1); autoplay(); });
slider.querySelector('.next').addEventListener('click', () => { slide(1); autoplay(); });
slider.addEventListener('pointerdown', e => { startX = e.target.closest('button') ? null : e.clientX; });
slider.addEventListener('pointerup', e => {
  if (startX !== null && Math.abs(e.clientX - startX) > 40) { slide(e.clientX < startX ? 1 : -1); autoplay(); }
  startX = null;
});
slider.addEventListener('dragstart', e => e.preventDefault());
autoplay();

// 站內搜尋
function filter() {
  const q = search.value.trim().toLowerCase();
  document.body.classList.toggle('searching', !!q);
  let hits = 0;
  $$('.item').forEach(el => { const ok = el.textContent.toLowerCase().includes(q); el.hidden = !ok; if (ok) hits++; });
  $$('.view h2, .view > p, .slider, #cart').forEach(el => { if (!el.closest('.item')) el.hidden = !!q; });
  $('footer').hidden = !!q;
  $('#empty').hidden = !q || hits > 0;
}
search.addEventListener('input', filter);

// 購物車（儲存在此裝置）
const books = Object.fromEntries($$('.add').map(b => [b.dataset.id, { name: b.dataset.name, price: +b.dataset.price }]));
let cart = {};
try {
  const saved = JSON.parse(localStorage.getItem('ngnl-cart')) || {};
  for (const id in books) if (Number.isInteger(saved[id]) && saved[id] > 0) cart[id] = saved[id];
} catch {}

function renderCart() {
  let count = 0, total = 0;
  const rows = Object.entries(cart).map(([id, n]) => {
    count += n; total += n * books[id].price;
    return `<li><span>${books[id].name}</span><span class="qty"><button data-id="${id}" data-d="-1" aria-label="減少">−</button>${n}<button data-id="${id}" data-d="1" aria-label="增加">＋</button></span></li>`;
  });
  $('#cart-list').innerHTML = rows.join('') || '<li class="muted">購物車是空的</li>';
  $('#cart-total').textContent = count ? `合計 NT$ ${total}（示意，不會實際結帳）` : '';
  $('#badge').textContent = count;
  $('#badge').hidden = !count;
  try { localStorage.setItem('ngnl-cart', JSON.stringify(cart)); } catch {}
}
function change(id, d) {
  cart[id] = (cart[id] || 0) + d;
  if (cart[id] <= 0) delete cart[id];
  renderCart();
}
let timer;
function toast(msg) {
  $('#toast').textContent = msg;
  $('#toast').classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => $('#toast').classList.remove('show'), 1500);
}
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.classList.contains('add')) { change(b.dataset.id, 1); toast('已加入購物車'); }
  else if (b.dataset.d) change(b.dataset.id, +b.dataset.d);
});
$('#copy').addEventListener('click', () =>
  navigator.clipboard.writeText($('.mail').textContent).then(() => toast('已複製信箱'), () => toast('無法複製，請長按信箱')));

// 安裝成 App
let prompt_;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt_ = e; $('#install').hidden = false; });
$('#install').addEventListener('click', () => { prompt_.prompt(); $('#install').hidden = true; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

renderCart();
route();
