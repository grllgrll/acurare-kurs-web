(() => {
  const tabList = document.querySelector('.day-tabs');
  const tabs = Array.from(tabList.querySelectorAll('.day-tab'));
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
  tabList.setAttribute('role', 'tablist');
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
    panels[i].tabIndex = 0;
  });
  function selectDay(index, focus = false) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
    });
    if (focus) tabs[index].focus({preventScroll: true});
  }
  function hashDay() { return tabs.findIndex(tab => tab.hash === location.hash); }
  selectDay(Math.max(0, hashDay()));
  function changeDay(index, focus) {
    selectDay(index, focus);
    try { history.replaceState(null, '', tabs[index].hash); } catch { /* Local previews may restrict history writes. */ }
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      changeDay(i, false);
    });
    tab.addEventListener('keydown', event => {
      const moves = { ArrowRight: (i+1)%tabs.length, ArrowLeft: (i+tabs.length-1)%tabs.length, Home: 0, End: tabs.length-1 };
      if (!(event.key in moves)) return;
      event.preventDefault();
      changeDay(moves[event.key], true);
    });
  });
  window.addEventListener('hashchange', () => {
    const index = hashDay();
    if (index >= 0) selectDay(index);
  });

  const nav = document.getElementById('navigation');
  const toggle = document.querySelector('.menu-button');
  const small = matchMedia('(max-width: 700px)');
  document.documentElement.classList.add('nav-ready');
  function setMenu(open) {
    nav.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
  }
  function screenChanged() { toggle.hidden = !small.matches; setMenu(false); }
  screenChanged();
  small.addEventListener('change', screenChanged);
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      toggle.focus();
    }
  });
})();
