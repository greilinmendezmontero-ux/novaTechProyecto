/* ==========================================================================
   contact.js — Validación del formulario de contacto
   Combina:
     - Validación nativa HTML5 (required, type="email", pattern, minlength...)
       consultada mediante la Constraint Validation API (validity).
     - Mensajes personalizados en español, mostrados junto a cada campo y
       enlazados con aria-describedby + aria-invalid para lectores de pantalla.
     - Resumen de errores (role="alert") y mensaje de éxito (role="status").
   GitHub Pages es un hosting estático (no ejecuta PHP ni backend), por eso el
   envío se simula. Si deseas recibir correos reales, consulta el README
   (sección "Envío real con Formspree").
   ========================================================================== */
(function () {
  'use strict';

  const form = document.getElementById('form-contacto');
  if (!form) return;

  const feedback = document.getElementById('form-feedback');
  const btnEnviar = form.querySelector('button[type="submit"]');
  const mensaje = document.getElementById('mensaje');
  const contador = document.getElementById('contador-mensaje');

  // Desactivamos las burbujas nativas para mostrar mensajes propios y coherentes
  form.setAttribute('novalidate', '');

  // Mensajes personalizados por campo y tipo de error
  const MENSAJES = {
    nombre: {
      valueMissing: 'Escribe tu nombre completo.',
      tooShort: 'El nombre debe tener al menos 3 caracteres.',
      patternMismatch: 'Usa solo letras y espacios.',
    },
    email: {
      valueMissing: 'Necesitamos tu correo para responderte.',
      typeMismatch: 'Escribe un correo válido, por ejemplo nombre@dominio.com.',
      patternMismatch: 'Escribe un correo válido, por ejemplo nombre@dominio.com.',
    },
    telefono: {
      patternMismatch: 'Usa entre 7 y 15 dígitos (puede empezar con +).',
    },
    asunto: {
      valueMissing: 'Selecciona el motivo de tu consulta.',
    },
    preferencia: {
      valueMissing: 'Indica cómo prefieres que te contactemos.',
    },
    mensaje: {
      valueMissing: 'Escribe tu mensaje.',
      tooShort: 'El mensaje debe tener al menos 20 caracteres.',
      tooLong: 'El mensaje no puede superar los 500 caracteres.',
    },
    privacidad: {
      valueMissing: 'Debes aceptar la política de privacidad para continuar.',
    },
  };

  // Devuelve el mensaje de error de un campo (o '' si es válido)
  function obtenerError(campo) {
    const v = campo.validity;
    const m = MENSAJES[campo.name] || {};
    if (v.valid) return '';
    if (v.valueMissing) return m.valueMissing || 'Este campo es obligatorio.';
    if (v.typeMismatch) return m.typeMismatch || 'Formato no válido.';
    if (v.patternMismatch) return m.patternMismatch || 'Formato no válido.';
    if (v.tooShort) return m.tooShort || `Mínimo ${campo.minLength} caracteres.`;
    if (v.tooLong) return m.tooLong || `Máximo ${campo.maxLength} caracteres.`;
    return campo.validationMessage;
  }

  // Pinta el estado (válido / inválido) de un campo o grupo de radios
  function validarCampo(campo) {
    const contenedor = campo.closest('.field');
    const errorEl = document.getElementById(`error-${campo.name}`);
    const error = obtenerError(campo);

    // Para radios, se marca todo el grupo
    const grupo = campo.type === 'radio' ? form.querySelectorAll(`[name="${campo.name}"]`) : [campo];
    grupo.forEach((c) => c.setAttribute('aria-invalid', error ? 'true' : 'false'));

    if (errorEl) errorEl.textContent = error;
    if (contenedor) {
      contenedor.classList.toggle('is-invalid', Boolean(error));
      contenedor.classList.toggle('is-valid', !error && campo.value.trim() !== '');
    }
    return !error;
  }

  // Campos únicos a validar (un representante por grupo de radios)
  function camposAValidar() {
    const vistos = new Set();
    return Array.from(form.elements).filter((el) => {
      if (!el.name || el.type === 'submit' || el.type === 'reset' || vistos.has(el.name)) return false;
      vistos.add(el.name);
      return true;
    });
  }

  function ocultarFeedback() {
    feedback.className = 'form-feedback';
    feedback.innerHTML = '';
  }

  // Validación en tiempo real: al salir del campo y mientras se corrige
  form.addEventListener('focusout', (e) => {
    if (e.target.name) validarCampo(e.target);
  });
  form.addEventListener('input', (e) => {
    const contenedor = e.target.closest('.field');
    if (contenedor && contenedor.classList.contains('is-invalid')) validarCampo(e.target);
  });
  form.addEventListener('change', (e) => {
    if (e.target.type === 'radio' || e.target.type === 'checkbox') validarCampo(e.target);
  });

  // Contador de caracteres del mensaje
  if (mensaje && contador) {
    const actualizarContador = () => {
      contador.textContent = `${mensaje.value.length} / ${mensaje.maxLength}`;
    };
    mensaje.addEventListener('input', actualizarContador);
    actualizarContador();
  }

  // Envío
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ocultarFeedback();

    const invalidos = camposAValidar().filter((c) => !validarCampo(c));

    if (invalidos.length) {
      // Resumen de errores con enlaces a cada campo
      feedback.className = 'form-feedback form-feedback--error is-visible';
      feedback.setAttribute('role', 'alert');
      feedback.innerHTML = `<strong>Revisa ${invalidos.length} campo(s) antes de enviar:</strong><ul>${
        invalidos.map((c) => `<li><a href="#${c.id}">${obtenerError(c)}</a></li>`).join('')
      }</ul>`;
      invalidos[0].focus();
      return;
    }

    // Simulación de envío (GitHub Pages no tiene servidor)
    btnEnviar.disabled = true;
    btnEnviar.textContent = 'Enviando…';

    setTimeout(() => {
      const nombre = form.nombre.value.trim().split(' ')[0];
      const ticket = `NT-${Date.now().toString().slice(-6)}`;

      // Primero se limpia el formulario (el evento reset oculta el feedback)…
      form.reset();
      btnEnviar.disabled = false;
      btnEnviar.textContent = 'Enviar mensaje';

      // …y después se muestra el mensaje de éxito
      feedback.className = 'form-feedback form-feedback--success is-visible';
      feedback.setAttribute('role', 'status');
      feedback.innerHTML = `<strong>¡Gracias, ${nombre.replace(/[<>&"]/g, '')}!</strong> Recibimos tu mensaje.
        Tu número de seguimiento es <code>${ticket}</code>. Te responderemos en menos de 24 horas hábiles.`;
      feedback.focus();
    }, 900);
  });

  // Al limpiar el formulario se quitan los estados visuales
  form.addEventListener('reset', () => {
    ocultarFeedback();
    form.querySelectorAll('.field').forEach((f) => f.classList.remove('is-valid', 'is-invalid'));
    form.querySelectorAll('.error-msg').forEach((el) => { el.textContent = ''; });
    form.querySelectorAll('[aria-invalid]').forEach((c) => c.removeAttribute('aria-invalid'));
    setTimeout(() => { if (contador) contador.textContent = `0 / ${mensaje.maxLength}`; }, 0);
  });
})();
