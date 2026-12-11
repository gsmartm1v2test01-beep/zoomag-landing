// Поддельная страница для калькулятора: ровно те элементы и свойства, которыми пользуется src/calculator.js.
export function el(tag) {
  const e = {
    tag, hidden: false, className: '', label: '', children: [], listeners: {},
    appendChild(c) { this.children.push(c); return c; },
    addEventListener(t, fn) { (this.listeners[t] ||= []).push(fn); },
    fire(t) { (this.listeners[t] || []).forEach(fn => fn()); },
  };
  let text = '';
  Object.defineProperty(e, 'textContent', {
    get: () => text + e.children.map(c => c.textContent || '').join(''),
    set: v => { text = v; e.children = []; if (e.onClear) e.onClear(); },
  });
  return e;
}

// Как настоящий <select>: значение — выбранный пункт, если он есть в списке, иначе первый.
// Очистка списка сбрасывает выбор, как в браузере.
export function select() {
  const s = el('select');
  let chosen = null;
  s.onClear = () => { chosen = null; };
  s.options = () => s.children.flatMap(c => (c.tag === 'optgroup' ? c.children : [c]));
  Object.defineProperty(s, 'value', {
    get: () => { const o = s.options(); return (o.find(x => x.value === chosen) || o[0] || { value: '' }).value; },
    set: v => { chosen = v; },
  });
  return s;
}
globalThis.Option ||= class { constructor(text, value) { this.text = text; this.value = value; this.tag = 'option'; } };

export function page() {
  const ids = {
    calc: el('article'), 'calc-food': select(), 'calc-weight': Object.assign(el('input'), { value: '' }),
    'calc-search': Object.assign(el('input'), { value: '' }), 'calc-search-empty': Object.assign(el('p'), { hidden: true }),
    'calc-variant-wrap': el('label'), 'calc-variant-label': el('span'), 'calc-variant': select(),
    'calc-result': el('p'), 'calc-source': el('p'), 'calc-chosen': el('p'), 'calc-variant-chosen': el('p'),
  };
  const species = [{ value: 'cat', checked: true, addEventListener(t, fn) { this.fn = fn; } },
    { value: 'dog', checked: false, addEventListener(t, fn) { this.fn = fn; } }];
  // Переключить «кошка / собака», как это делает покупатель.
  const pick = value => { species.forEach(r => { r.checked = r.value === value; }); species.find(r => r.checked).fn(); };
  return {
    ids, pick,
    doc: {
      getElementById: id => ids[id] || null,
      querySelectorAll: () => species,
      createElement: tag => el(tag),
    },
  };
}
