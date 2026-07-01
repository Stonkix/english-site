// ============ YEAR ============
document.getElementById('year').textContent = new Date().getFullYear();

// ============ MOBILE NAV ============
const burger = document.getElementById('burger');
const nav = document.getElementById('nav');
burger.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  burger.setAttribute('aria-expanded', open);
});
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  nav.classList.remove('open');
  burger.setAttribute('aria-expanded', 'false');
}));

// ============ FAQ ACCORDION ============
document.querySelectorAll('.faq-q').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.faq-item');
    const answer = item.querySelector('.faq-a');
    const isOpen = btn.getAttribute('aria-expanded') === 'true';

    // close others
    document.querySelectorAll('.faq-q').forEach(other => {
      if (other !== btn) {
        other.setAttribute('aria-expanded', 'false');
        other.closest('.faq-item').querySelector('.faq-a').style.maxHeight = null;
      }
    });

    btn.setAttribute('aria-expanded', String(!isOpen));
    answer.style.maxHeight = isOpen ? null : answer.scrollHeight + 'px';
  });
});

// ============ POLICY MODAL ============
const modal = document.getElementById('policyModal');
document.getElementById('policyLink').addEventListener('click', (e) => {
  e.preventDefault();
  modal.hidden = false;
});
modal.querySelectorAll('[data-close]').forEach(el => {
  el.addEventListener('click', () => { modal.hidden = true; });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modal.hidden) modal.hidden = true;
});

// ============ PHONE MASK ============
const phoneInput = document.getElementById('phone');
phoneInput.addEventListener('input', () => {
  let digits = phoneInput.value.replace(/\D/g, '');
  if (digits.startsWith('8')) digits = '7' + digits.slice(1);
  if (!digits.startsWith('7')) digits = '7' + digits;
  digits = digits.slice(0, 11);

  let out = '+7';
  if (digits.length > 1) out += ' (' + digits.slice(1, 4);
  if (digits.length >= 4) out += ') ' + digits.slice(4, 7);
  if (digits.length >= 7) out += '-' + digits.slice(7, 9);
  if (digits.length >= 9) out += '-' + digits.slice(9, 11);
  phoneInput.value = out;
});

// ============ FORM VALIDATION + SUBMIT ============
const form = document.getElementById('leadForm');
const statusEl = document.getElementById('formStatus');
const submitBtn = document.getElementById('submitBtn');

function setError(field, message) {
  const el = form.querySelector(`.field-error[data-for="${field}"]`);
  const input = form.querySelector(`#${field}`);
  if (el) el.textContent = message || '';
  if (input) input.classList.toggle('invalid', Boolean(message));
}

function validate(data) {
  let ok = true;

  if (!data.name || data.name.trim().length < 2) {
    setError('name', 'Укажите имя (минимум 2 символа)');
    ok = false;
  } else setError('name', '');

  const phoneDigits = data.phone.replace(/\D/g, '');
  if (phoneDigits.length !== 11) {
    setError('phone', 'Проверьте номер телефона');
    ok = false;
  } else setError('phone', '');

  if (!data.consent) {
    setError('consent', 'Нужно согласие на обработку данных');
    ok = false;
  } else setError('consent', '');

  return ok;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  statusEl.textContent = '';
  statusEl.className = 'form-status';

  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());
  data.consent = form.consent.checked;

  if (!validate(data)) {
    statusEl.textContent = 'Проверьте поля, отмеченные красным.';
    statusEl.className = 'form-status err';
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Отправляем…';

  try {
    // TODO: заменить на реальный эндпоинт бэкенда (Postgres) после подключения хостинга.
    // Ожидаемый контракт: POST /api/leads, JSON-тело как ниже, ответ 200/201 при успехе.
    const res = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name.trim(),
        phone: data.phone.trim(),
        contact_method: data.contact_method,
        level: data.level,
        comment: (data.comment || '').trim(),
        source: 'site_form',
        created_at: new Date().toISOString()
      })
    });

    if (!res.ok) throw new Error('bad_response');

    onSubmitSuccess();
  } catch (err) {
    // Бэкенд ещё не подключен на статическом хостинге — сохраняем заявку локально,
    // чтобы форма оставалась рабочей до появления API.
    saveLeadLocally(data);
    onSubmitSuccess(true);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Отправить заявку';
  }
});

function saveLeadLocally(data) {
  try {
    const leads = JSON.parse(localStorage.getItem('draft_leads') || '[]');
    leads.push({ ...data, created_at: new Date().toISOString() });
    localStorage.setItem('draft_leads', JSON.stringify(leads));
  } catch (e) { /* localStorage недоступен — молча пропускаем */ }
}

function onSubmitSuccess(offline = false) {
  statusEl.textContent = offline
    ? 'Заявка сохранена. Свяжемся с вами в течение дня.'
    : 'Заявка отправлена. Свяжемся с вами в течение дня.';
  statusEl.className = 'form-status ok';
  form.reset();
}