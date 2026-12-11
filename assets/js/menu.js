(function () {
  var STORAGE_KEY = 'cm-theme';
  var THEMES = [
    { id: 'default', name: 'Default' },
    { id: 'light', name: 'Light' },
    { id: 'dark', name: 'Dark' },
    { id: 'forest', name: 'Forest Green' },
    { id: 'azure-night', name: 'Azure Night' },
    { id: 'desert-sunset', name: 'Desert Sunset' },
    { id: 'arctic-dawn', name: 'Arctic Dawn' },
    { id: 'plum-midnight', name: 'Plum Midnight' }
  ];

  var root = document.documentElement;

  function currentTheme() {
    return root.getAttribute('data-theme') || 'default';
  }

  function applyTheme(id) {
    if (id === 'default') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', id);
    try { localStorage.setItem(STORAGE_KEY, id); } catch (e) {}
  }

  function slug(text) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
  }

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text) node.textContent = text;
    return node;
  }

  function buildToc(list) {
    var used = {};
    var heads = document.querySelectorAll('.content-inner h2, .content-inner h3');
    var sub = null;
    Array.prototype.forEach.call(heads, function (h) {
      if (!h.id) {
        var base = slug(h.textContent), id = base, n = 2;
        while (used[id] || document.getElementById(id)) id = base + '-' + n++;
        h.id = id;
      }
      used[h.id] = true;
      var li = el('li');
      li.appendChild(el('a', { href: '#' + h.id }, h.textContent));
      if (h.tagName === 'H2') {
        list.appendChild(li);
        sub = null;
      } else {
        var parent = list.lastElementChild;
        if (!parent) { list.appendChild(li); return; }
        if (!sub) { sub = el('ul'); parent.appendChild(sub); }
        sub.appendChild(li);
      }
    });
  }

  // Theme drop-down: a button that opens a listbox of themes, each with a colour preview
  function buildThemeSelect(box) {
    var active = Math.max(0, THEMES.findIndex(function (t) { return t.id === currentTheme(); }));
    var selected = active;

    var label = el('span', { 'class': 'theme-label', id: 'theme-label' }, 'Theme');
    var btn = el('button', {
      type: 'button', 'class': 'theme-select', id: 'theme-select',
      'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': 'theme-list',
      'aria-labelledby': 'theme-label theme-value'
    });
    var btnSwatch = el('span', { 'class': 'swatch', 'aria-hidden': 'true', 'data-theme': THEMES[selected].id });
    var btnName = el('span', { 'class': 'theme-value', id: 'theme-value' }, THEMES[selected].name);
    btn.appendChild(btnSwatch);
    btn.appendChild(btnName);
    btn.appendChild(el('span', { 'class': 'chev', 'aria-hidden': 'true' }));

    var list = el('ul', {
      role: 'listbox', id: 'theme-list', 'class': 'theme-list', tabindex: '-1',
      'aria-labelledby': 'theme-label', hidden: ''
    });
    var items = THEMES.map(function (t, i) {
      var li = el('li', { role: 'option', id: 'theme-opt-' + t.id, 'aria-selected': i === selected ? 'true' : 'false' });
      li.appendChild(el('span', { 'class': 'swatch', 'aria-hidden': 'true', 'data-theme': t.id }));
      li.appendChild(el('span', { 'class': 'theme-name' }, t.name));
      li.addEventListener('click', function () { choose(i); });
      list.appendChild(li);
      return li;
    });

    function isOpen() { return !list.hidden; }

    function setActive(i) {
      active = (i + items.length) % items.length;
      items.forEach(function (li, n) { li.classList.toggle('active', n === active); });
      list.setAttribute('aria-activedescendant', items[active].id);
      items[active].scrollIntoView({ block: 'nearest' });
    }

    function open() {
      list.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      setActive(selected);
      list.focus();
    }

    function close(returnFocus) {
      if (!isOpen()) return;
      list.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      list.removeAttribute('aria-activedescendant');
      items.forEach(function (li) { li.classList.remove('active'); });
      if (returnFocus) btn.focus();
    }

    function choose(i) {
      selected = i;
      applyTheme(THEMES[i].id);
      items.forEach(function (li, n) { li.setAttribute('aria-selected', n === i ? 'true' : 'false'); });
      btnSwatch.setAttribute('data-theme', THEMES[i].id);
      btnName.textContent = THEMES[i].name;
      close(true);
    }

    btn.addEventListener('click', function () { isOpen() ? close(false) : open(); });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!isOpen()) open(); }
    });
    list.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
      else if (e.key === 'End') { e.preventDefault(); setActive(items.length - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); }
      else if (e.key === 'Tab') { close(false); }
    });

    box.appendChild(label);
    box.appendChild(btn);
    box.appendChild(list);
    return { close: close, isOpen: isOpen };
  }

  function init() {
    var bar = document.getElementById('menubar');
    var toggle = document.getElementById('menu-toggle');
    var panel = document.getElementById('site-menu');
    var sectionLabel = document.getElementById('menubar-section');
    if (!bar || !toggle || !panel) return;

    var inner = el('div', { 'class': 'site-menu-inner' });

    var nav = el('nav', { 'aria-label': 'Table of contents' });
    nav.appendChild(el('h2', {}, 'Contents'));
    var toc = el('ul', { 'class': 'menu-toc' });
    nav.appendChild(toc);
    inner.appendChild(nav);

    var settings = el('section', { 'class': 'menu-settings', 'aria-label': 'Settings' });
    settings.appendChild(el('h2', {}, 'Settings'));
    var themeBox = el('div', { 'class': 'menu-theme' });
    settings.appendChild(themeBox);
    inner.appendChild(settings);
    panel.appendChild(inner);

    buildToc(toc);
    var themeSelect = buildThemeSelect(themeBox);

    function isOpen() { return toggle.getAttribute('aria-expanded') === 'true'; }

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.classList.toggle('open', open);
      if (!open) themeSelect.close(false);
    }

    toggle.addEventListener('click', function () { setOpen(!isOpen()); });

    // Retract once a destination is chosen
    toc.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) setOpen(false);
    });

    // Retract on a tap anywhere outside the bar and menu
    document.addEventListener('click', function (e) {
      if (isOpen() && !bar.contains(e.target)) setOpen(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (themeSelect.isOpen()) { themeSelect.close(true); return; }
      if (isOpen()) { setOpen(false); toggle.focus(); }
    });

    // Highlight the section in view and show its name in the bar
    if ('IntersectionObserver' in window) {
      var links = {};
      Array.prototype.forEach.call(toc.querySelectorAll('a'), function (a) {
        links[a.getAttribute('href').slice(1)] = a;
      });
      var visible = [];
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var i = visible.indexOf(en.target);
          if (en.isIntersecting && i < 0) visible.push(en.target);
          if (!en.isIntersecting && i >= 0) visible.splice(i, 1);
        });
        Object.keys(links).forEach(function (k) { links[k].removeAttribute('aria-current'); });
        if (visible.length) {
          visible.sort(function (a, b) { return a.getBoundingClientRect().top - b.getBoundingClientRect().top; });
          links[visible[0].id].setAttribute('aria-current', 'true');
          if (sectionLabel) sectionLabel.textContent = visible[0].textContent;
        }
      }, { rootMargin: '-40px 0px -60% 0px' });
      Object.keys(links).forEach(function (k) { io.observe(document.getElementById(k)); });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
