(() => {
  const form = document.getElementById('scholarship');
  const status = document.getElementById('app-status');
  const button = form.querySelector('button[type="submit"]');
  const uploads = Array.from(form.querySelectorAll('input[type="file"]'));
  // server.py only answers on this computer. Everywhere else the application is sent by e-mail.
  const mode = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) ? 'upload' : 'email';

  for (const part of document.querySelectorAll('[data-mode]')) {
    part.hidden = part.dataset.mode !== mode;
    if (part.matches('fieldset')) part.disabled = part.hidden;
  }

  if (mode === 'email') {
    const fallback = document.getElementById('app-mail-fallback');
    const draft = document.getElementById('app-text');
    const mail = document.getElementById('app-mail');
    const name = form.elements.full_name;
    const picked = select => select.selectedOptions[0].textContent.trim();
    button.textContent = button.dataset.emailLabel;

    form.addEventListener('input', () => {
      name.setCustomValidity('');
      status.textContent = '';
      fallback.hidden = true;
    });

    form.addEventListener('submit', event => {
      event.preventDefault();
      name.setCustomValidity(name.value.trim() ? '' : 'Lütfen bu alanı doldurun.');
      if (!form.reportValidity()) return;
      const subject = 'ACURARE Varyant Analizi Kursu - Bursiyer başvurusu';
      const text = [
        '26-28 Mart 2027 ACURARE Varyant Analizi Kursu',
        'Bursiyer başvurusu',
        '',
        'Ad soyad: ' + name.value.trim(),
        'E-posta: ' + form.elements.email.value.trim(),
        'Devam eden eğitimin alanı: ' + picked(form.elements.study_field),
        'Devam eden eğitim: ' + picked(form.elements.training),
        '',
        'Ekler: özgeçmiş (CV) ve motivasyon mektubu',
      ].join('\n');
      draft.value = text;
      mail.href = 'mailto:acurare@acibadem.edu.tr?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
      fallback.hidden = false;
      status.classList.remove('error');
      status.textContent = 'E-posta taslağınız açılıyor. Özgeçmişinizi ve motivasyon mektubunuzu ekleyip gönderin; başvurunuz e-postayı gönderdiğinizde tamamlanır. E-posta uygulamanız açılmazsa aşağıdaki bilgileri kopyalayıp belgelerinizle birlikte acurare@acibadem.edu.tr adresine gönderin.';
      mail.click();
      status.focus();
    });
    return;
  }

  function checkFile(input) {
    const file = input.files[0];
    let message = '';
    if (file && (!file.size || file.size > 10 * 1024 * 1024)) {
      message = 'Boş olmayan, en fazla 10 MB boyutunda bir dosya seçin.';
    } else if (file && !/\.(pdf|docx)$/i.test(file.name)) {
      message = 'PDF veya DOCX biçiminde bir dosya seçin.';
    }
    input.setCustomValidity(message);
  }
  uploads.forEach(input => input.addEventListener('change', () => checkFile(input)));

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    uploads.forEach(checkFile);
    if (!form.reportValidity()) return;
    button.disabled = true;
    form.setAttribute('aria-busy', 'true');
    status.classList.remove('error');
    status.textContent = 'Belgeleriniz yükleniyor…';
    try {
      const response = await fetch(form.action, {method:'POST', body:new FormData(form), headers:{Accept:'application/json'}});
      if (!response.headers.get('content-type')?.includes('application/json')) throw new Error();
      const result = await response.json();
      if (!response.ok) {
        status.textContent = result.error || 'Başvuru kaydedilemedi. Bilgilerinizi kontrol edip yeniden deneyin.';
        status.classList.add('error');
      } else if (result.reference) {
        form.reset();
        form.hidden = true;
        status.textContent = 'Başvurunuz ve her iki belgeniz alındı. Başvuru numaranız: ' + result.reference;
      } else {
        throw new Error();
      }
    } catch {
      status.classList.add('error');
      status.textContent = 'Başvurunun kaydedildiği doğrulanamadı. Bağlantınızı kontrol edip tekrar deneyin.';
    } finally {
      button.disabled = false;
      form.removeAttribute('aria-busy');
      status.focus();
    }
  });
})();
