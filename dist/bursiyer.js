(() => {
  const form = document.getElementById('scholarship');
  const status = document.getElementById('app-status');
  const button = form.querySelector('button[type="submit"]');
  const uploads = Array.from(form.querySelectorAll('input[type="file"]'));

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
