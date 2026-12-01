(() => {
  const tabList = document.querySelector('.day-tabs');
  if (!tabList) return;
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

})();

(() => {
  const nav = document.getElementById('navigation');
  const toggle = document.querySelector('.menu-button');
  const small = matchMedia('(max-width: 1100px)');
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

(() => {
  const form = document.getElementById('billing-form');
  if (!form) return;
  const fieldsets = Array.from(form.querySelectorAll('.billing-fields'));
  const status = document.getElementById('billing-status');
  const retry = document.getElementById('billing-retry');
  const manualCopy = document.getElementById('manual-copy');
  const draft = document.getElementById('billing-text');
  const mail = document.getElementById('billing-mail');
  const submit = form.querySelector('[type="submit"]');
  let revision = 0;

  function resetDraft() {
    revision++;
    status.textContent = '';
    draft.value = '';
    retry.hidden = true;
    manualCopy.hidden = true;
  }

  function showPaymentFields() {
    const type = form.elements.paymentType.value;
    for (const group of fieldsets) {
      const active = group.dataset.payment === type;
      group.hidden = !active;
      group.disabled = !active;
    }
  }

  form.addEventListener('input', event => {
    resetDraft();
    if (event.target.matches('.billing-fields input, .billing-fields textarea')) {
      event.target.setCustomValidity('');
    }
  });
  form.addEventListener('change', event => {
    if (event.target.name === 'paymentType') {
      resetDraft();
      showPaymentFields();
    }
  });
  window.addEventListener('pageshow', showPaymentFields);

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const group = fieldsets.find(section => !section.disabled);
    const entries = Array.from(group.querySelectorAll('input, textarea'));
    for (const input of entries) {
      input.setCustomValidity(input.value.trim() ? '' : 'Lütfen bu alanı doldurun.');
    }
    if (!form.reportValidity()) return;
    const version = revision;
    const heading = form.elements.paymentType.value === 'corporate' ? 'Kurumsal ödeme' : 'Bireysel ödeme';
    const lines = entries.map(input => input.labels[0].textContent.trim() + ': ' + input.value.trim());
    const text = ['26-28 Mart 2027 ACURARE Varyant Analizi Kursu', heading, '', ...lines].join('\n');
    submit.disabled = true;
    let copied = false;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      // The manual copy field also works offline and when clipboard access is denied.
    } finally {
      submit.disabled = false;
    }
    if (revision !== version) return;

    retry.hidden = false;
    manualCopy.hidden = copied;
    if (copied) {
      status.textContent = 'Bilgiler kopyalandı. E-postaya yapıştırıp ACURARE’ye gönderin. E-posta uygulamanız açılmazsa aşağıdaki bağlantıyı kullanın.';
      mail.click();
    } else {
      status.textContent = 'Aşağıdaki metni kopyalayın, kayıt e-postasını açıp metni yapıştırın ve ACURARE’ye gönderin.';
      draft.value = text;
      draft.focus();
      draft.select();
    }
  });

  showPaymentFields();
  document.getElementById('billing-basic').hidden = true;
  form.hidden = false;
})();
