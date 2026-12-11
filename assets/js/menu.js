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
      var link = el('a', { href: '#' + h.id }, h.textContent);
      var li = el('li');
      li.appendChild(link);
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

  function buildThemes(box) {
    var active = currentTheme();
    THEMES.forEach(function (t) {
      var label = el('label', { 'class': 'theme-option' });
      var input = el('input', { type: 'radio', name: 'cm-theme', value: t.id });
      if (t.id === active) input.checked = true;
      input.addEventListener('change', function () { if (input.checked) applyTheme(t.id); });
      var name = el('span', { 'class': 'theme-name' }, t.name);
      if (t.note) {
        name.appendChild(document.createTextNode(' '));
        name.appendChild(el('small', {}, '(' + t.note + ')'));
      }
      label.appendChild(input);
      label.appendChild(el('span', { 'class': 'swatch', 'data-theme': t.id, 'aria-hidden': 'true' }));
      label.appendChild(name);
      box.appendChild(label);
    });
  }

  function init() {
    var toggle = el('button', {
      type: 'button', 'class': 'menu-toggle', id: 'menu-toggle',
      'aria-expanded': 'false', 'aria-controls': 'site-menu'
    });
    toggle.appendChild(document.createTextNode('Menu'));
    toggle.appendChild(el('span', { 'class': 'chev', 'aria-hidden': 'true' }));

    var panel = el('div', { 'class': 'site-menu', id: 'site-menu', hidden: '' });

    var nav = el('nav', { 'aria-label': 'Table of contents' });
    nav.appendChild(el('h2', {}, 'Contents'));
    var toc = el('ul', { 'class': 'menu-toc' });
    nav.appendChild(toc);
    panel.appendChild(nav);

    var settings = el('section', { 'class': 'menu-settings', 'aria-label': 'Settings' });
    settings.appendChild(el('h2', {}, 'Settings'));
    var fs = el('fieldset');
    fs.appendChild(el('legend', {}, 'Theme'));
    var themeBox = el('div', { 'class': 'menu-themes' });
    fs.appendChild(themeBox);
    settings.appendChild(fs);
    panel.appendChild(settings);

    document.body.appendChild(toggle);
    document.body.appendChild(panel);

    buildToc(toc);
    buildThemes(themeBox);

    function setOpen(open) {
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    toggle.addEventListener('click', function () { setOpen(panel.hidden); });

    toc.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) setOpen(false);
    });

    document.addEventListener('click', function (e) {
      if (!panel.hidden && !panel.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) { setOpen(false); toggle.focus(); }
    });

    // Mark the section currently in view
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
        }
      }, { rootMargin: '0px 0px -60% 0px' });
      Object.keys(links).forEach(function (k) { io.observe(document.getElementById(k)); });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
