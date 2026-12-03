(() => {
  'use strict';
  const form = document.getElementById('contact-form');
  const status = document.getElementById('contact-status');
  const submit = form.querySelector('button[type="submit"]');
  const messages = {
    es: {
      sending: 'Enviando mensaje…', sent: 'Gracias. Tu mensaje se envió.',
      invalid: 'Revisa los campos. Usa un teléfono de 7 a 15 dígitos.',
      unavailable: 'El formulario no está disponible.', // Puedes intentar escribir por correo directo.
      limit: 'Hay demasiados intentos. Inténtalo de nuevo en unos minutos.',
      delivery: 'No se pudo confirmar el envío. Tu mensaje sigue en el formulario.',
    },
    en: {
      sending: 'Sending your message…', sent: 'Thank you. Your message was sent.',
      invalid: 'Check your entries. Use a phone number with 7 to 15 digits.',
      unavailable: 'The form is unavailable.', // You can try emailing directly.
      limit: 'Too many attempts. Please try again in a few minutes.',
      delivery: 'Delivery could not be confirmed. Your message is still in the form.',
    },
  };
  let state;
  function report(next) {
    state = next;
    status.textContent = (messages[document.documentElement.lang] || messages.es)[state] || '';
  }
  document.addEventListener('portfolio-language-change', () => report(state));

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    if (location.protocol === 'file:') return report('unavailable');
    const payload = new URLSearchParams(new FormData(form));
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    report('sending');
    try {
      const response = await fetch('/', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: payload.toString(), signal: AbortSignal.timeout(12000),
      });
      if (response.status === 404 || response.status === 405) return report('unavailable');
      if (!response.ok) return report(response.status === 429 ? 'limit' : 'delivery');
      form.reset();
      report('sent');
    } catch {
      report('delivery');
    } finally {
      submit.disabled = false;
      form.removeAttribute('aria-busy');
    }
  });
})();
