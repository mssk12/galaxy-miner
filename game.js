(() => {
  const SAVE_KEY = 'galaxy-miner-save-v1';
  const BASE_INCOME = 1; // $ za sekundu bez vylepšení

  const upgrades = {
    click: { baseCost: 10,  growth: 1.5  }, // +1 $ za klik na level
    auto:  { baseCost: 25,  growth: 1.6  }, // +1 autoklik za sekundu na level
    speed: { baseCost: 200, growth: 2.2  }, // každý level +50 % k výkonu robotov
  };

  let state = load() || { money: 0, total: 0, clicks: 0, levels: { click: 0, auto: 0, speed: 0 }, last: Date.now() };

  const clickValue  = () => 1 + state.levels.click;
  const autoClicks  = () => state.levels.auto * (1 + 0.5 * state.levels.speed);
  const incomePerSec = () => BASE_INCOME + autoClicks() * clickValue();
  const cost = id => Math.ceil(upgrades[id].baseCost * Math.pow(upgrades[id].growth, state.levels[id]));

  function fmt(n) {
    if (n < 1000) return '$' + (Math.floor(n * 10) / 10).toLocaleString('sk-SK');
    const units = ['', 'tis.', 'mil.', 'mld.', 'bil.', 'bld.'];
    let i = 0; while (n >= 1000 && i < units.length - 1) { n /= 1000; i++; }
    return '$' + n.toFixed(2) + ' ' + units[i];
  }

  function earn(x) { state.money += x; state.total += x; }

  function buy(id) {
    const c = cost(id);
    if (state.money < c) return;
    state.money -= c;
    state.levels[id]++;
    render(); save();
  }

  const $ = s => document.querySelector(s);
  const els = {
    money: $('#money'), rate: $('#rate'), clickValue: $('#clickValue'), stats: $('#stats'),
    click: $('#up-click'), auto: $('#up-auto'), speed: $('#up-speed'),
  };

  const descs = {
    click: () => `Klik: ${fmt(clickValue())} → ${fmt(clickValue() + 1)}`,
    auto:  () => `Roboty klikajú ${autoClicks().toFixed(1)}× za s → ${(autoClicks() + (1 + 0.5 * state.levels.speed)).toFixed(1)}×`,
    speed: () => `Výkon robotov +50 % (teraz ×${(1 + 0.5 * state.levels.speed).toFixed(1)})`,
  };

  for (const id of Object.keys(upgrades)) {
    els[id].querySelector('.buy').addEventListener('click', () => buy(id));
  }

  function render() {
    els.money.textContent = fmt(state.money);
    els.rate.textContent = `+${fmt(incomePerSec())} / s`;
    els.clickValue.textContent = '+' + fmt(clickValue());
    for (const id of Object.keys(upgrades)) {
      const el = els[id], c = cost(id), btn = el.querySelector('.buy');
      el.querySelector('.lvl').textContent = 'lvl ' + state.levels[id];
      el.querySelector('.desc').textContent = descs[id]();
      btn.textContent = (state.levels[id] ? 'Upgrade ' : 'Kúpiť ') + fmt(c);
      btn.disabled = state.money < c;
    }
    els.speed.style.display = state.levels.auto > 0 ? '' : 'none';
    els.stats.textContent = `Kliky: ${state.clicks} · Spolu zarobené: ${fmt(state.total)}`;
  }

  $('#mineBtn').addEventListener('click', e => {
    const v = clickValue();
    earn(v); state.clicks++;
    const f = document.createElement('div');
    f.className = 'float'; f.textContent = '+' + fmt(v);
    f.style.left = (e.clientX || window.innerWidth / 2) + 'px';
    f.style.top = (e.clientY || window.innerHeight / 2) + 'px';
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 800);
    render();
  });

  $('#resetBtn').addEventListener('click', () => {
    if (!confirm('Naozaj chceš začať odznova?')) return;
    localStorage.removeItem(SAVE_KEY);
    state = { money: 0, total: 0, clicks: 0, levels: { click: 0, auto: 0, speed: 0 }, last: Date.now() };
    render();
  });

  function save() { state.last = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
  function load() {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; }
  }

  // Zárobok počas neprítomnosti (max 8 hodín)
  const away = Math.min((Date.now() - (state.last || Date.now())) / 1000, 8 * 3600);
  if (away > 1) earn(away * incomePerSec());

  let prev = performance.now();
  setInterval(() => {
    const now = performance.now();
    earn(incomePerSec() * (now - prev) / 1000);
    prev = now;
    render();
  }, 100);
  setInterval(save, 5000);
  window.addEventListener('beforeunload', save);
  render();
})();
