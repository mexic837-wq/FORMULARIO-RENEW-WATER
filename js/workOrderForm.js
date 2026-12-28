/* ============================================================
   RENEW WATER — js/workOrderForm.js
   Responsabilidades EXCLUSIVAS de la Orden de Trabajo:
     · Recolección de todos los campos del Work Order
     · Validación básica (campos required)
     · Limpieza del formulario tras envío exitoso
     · handleWorkOrderSubmit() — handler de submit
   ============================================================ */

/* ════════════════════════════════════════════════════════════
   RECOLECTAR DATOS — Work Order
════════════════════════════════════════════════════════════ */

/**
 * Lee todos los campos del formulario de Orden de Trabajo y retorna un objeto JSON.
 * @param {HTMLFormElement} formEl
 * @returns {Object} payload listo para enviar al webhook
 */
function collectWorkOrderData(formEl) {
  const data = {};
  const X = (cond) => (cond ? 'X' : '');
  const fecha = _woVal('wo_date');

  // ── Comprador ──
  data.comprador = {
    nombre:        _woVal('wo_purchaser'),
    segundoNombre: _woVal('wo_second_purchaser'),
    telefono:      _woVal('wo_phone'),
    email:         _woVal('wo_email'),
    direccion:     _woVal('wo_address'),
    ciudad:        _woVal('wo_city'),
    estado:        _woVal('wo_state'),
    zipCode:       _woVal('wo_zip'),
    // La foto del ID se captura una sola vez, en la Aplicación de Crédito
    fotoId:        document.getElementById('ca_id_photo_preview')?.dataset.base64 || "",
  };

  // ── Equipos ──
  data.equipos = {
    terminosPrevios: _woChecked('eq_prev'),
    suavizadorCasa:  _woChecked('eq_softener'),
    osmosisReversa:  _woChecked('eq_ro'),
    aguaAlcalina:    _woChecked('eq_alkaline'),
    aguaCiudad:      _woChecked('eq_city'),
    aguaPozo:        _woChecked('eq_well'),
    otro:            _woChecked('eq_other'),
    otro_texto:      _woVal('eq_other_text'),
    tipoLinea:       _woVal('wo_line_type'),
    productoEspecifico: _woVal('wo_specify_product'),
  };

  // ── Instalación ──
  data.instalacion = {
    fechaEstimada:           _woVal('wo_install_date'),
    horario:                 _woRadio(formEl, 'wo_schedule'),
    instruccionesEspeciales: _woVal('wo_special_instructions'),
    // Claves heredadas: el flujo del grupo en n8n las espera; v4 ya no las captura
    personasEnCasa: '', tipoPiso: '', conexionRefrigerador: '', granossDureza: '',
  };

  // ── Claves heredadas (compatibilidad con el flujo existente del grupo) ──
  data.finanzas = {
    precioContado: '', instalacion: '', cuotaInicial: _woVal('wo_down_payment'),
    saldo_financiado: '', cantidad_financiar: '', terminos_pago: '', apr: '',
    cargosFinancieros: '', totalPagos: '', tarjetaMonto: '',
  };
  data.tarjeta = { numero: '', expiracion: '', cvv: '' };

  // ── Pago ──
  const pago = _woRadio(formEl, 'wo_payment');
  data.pago = {
    metodo:        pago,
    inicial:       _woVal('wo_down_payment'),
    otroMetodo:    _woVal('wo_pay_other_text'),
  };

  // ── Representante ──
  data.nombre_dealer = _woVal('wo_rep_name');
  data.negocio_procedencia = _woRadio(formEl, 'wo_business_section');

  // ── Firmas ──
  const sig = (canvasId) => {
    const c = document.getElementById(canvasId);
    return (c && checkSignatureDrawn(canvasId)) ? c.toDataURL('image/png') : "";
  };
  data.firmas = {
    comprador_1:   sig('wo-firma-comprador'),
    comprador_2:   sig('wo-firma-comprador-2'),
    representante: sig('wo-firma-rep'),
  };

  // ── Campos planos con los nombres EXACTOS del molde_orden_v4.pdf ──
  // n8n puede enviar este objeto tal cual a /api/generar-orden.
  data.datos_pdf = {
    fecha_orden: fecha,
    telefono: data.comprador.telefono,
    comprador_1: data.comprador.nombre,
    comprador_2: data.comprador.segundoNombre,
    email: data.comprador.email,
    direccion: data.comprador.direccion,
    ciudad: data.comprador.ciudad,
    estado: data.comprador.estado,
    zip: data.comprador.zipCode,
    terminos_previos: X(data.equipos.terminosPrevios),
    equipo_softener:  X(data.equipos.suavizadorCasa),
    equipo_ro:        X(data.equipos.osmosisReversa),
    equipo_alkaline:  X(data.equipos.aguaAlcalina),
    agua_ciudad:      X(data.equipos.aguaCiudad),
    equipo_well:      X(data.equipos.aguaPozo),
    equipo_otro:      X(data.equipos.otro),
    equipo_otro_texto: data.equipos.otro_texto,
    tipo_linea: data.equipos.tipoLinea,
    producto_especifico: data.equipos.productoEspecifico,
    fecha_inst: data.instalacion.fechaEstimada,
    hora_9_2: X(data.instalacion.horario === '9:00am-2:00pm'),
    hora_2_6: X(data.instalacion.horario === '2:00pm-6:00pm'),
    instrucciones: data.instalacion.instruccionesEspeciales,
    pago_efectivo:   X(pago === 'Cash'),
    pago_financiado: X(pago === 'Financed'),
    pago_tarjeta:    X(pago === 'Credit Card'),
    pago_inicial:    X(!!data.pago.inicial),
    cuota_inicial:   data.pago.inicial,
    pago_otro:       X(pago === 'Other'),
    pago_otro_texto: data.pago.otroMetodo,
    firma_comp1: data.firmas.comprador_1,
    firma_comp2: data.firmas.comprador_2,
    firma_rep:   data.firmas.representante,
    fecha_c1:  data.firmas.comprador_1 ? fecha : '',
    fecha_c2:  data.firmas.comprador_2 ? fecha : '',
    fecha_rep: data.firmas.representante ? fecha : '',
    nombre_rep: data.nombre_dealer,
  };

  // Foto de evidencia (el cliente firmando)
  data.foto_evidencia = document.getElementById('wo_evidencia_preview')?.dataset.base64 || "";

  // Metadatos internos
  data._tipo      = 'orden_trabajo';
  data._timestamp = new Date().toISOString();

  return data;
}

/* ════════════════════════════════════════════════════════════
   VALIDACIÓN — Work Order
════════════════════════════════════════════════════════════ */

/**
 * Valida los campos requeridos del formulario de Orden de Trabajo.
 * @param {HTMLFormElement} formEl
 * @returns {boolean}
 */
function validateWorkOrderForm(formEl) {
  let valid = true;
  formEl.querySelectorAll('[required]').forEach(field => {
    field.classList.remove('error');
    if (field.parentElement.classList.contains('pill-group')) {
      field.parentElement.classList.remove('error');
    }

    let isInvalid = false;
    if (field.type === 'radio' || field.type === 'checkbox') {
      const name = field.name;
      const checked = formEl.querySelector(`input[name="${name}"]:checked`);
      if (!checked) isInvalid = true;
    } else {
      if (!field.value.trim()) isInvalid = true;
    }

    if (isInvalid) {
      valid = false;
      if (field.type === 'radio' || field.type === 'checkbox') {
        field.parentElement.classList.add('error');
      } else {
        field.classList.add('error');
      }
    }
  });
  return valid;
}

/* ════════════════════════════════════════════════════════════
   RESET — Work Order
════════════════════════════════════════════════════════════ */

/**
 * Limpiar completamente el formulario de Orden de Trabajo.
 * @param {HTMLFormElement} formEl
 */
function resetWorkOrderForm(formEl) {
  formEl.reset();
  formEl.querySelectorAll('input[type="radio"], input[type="checkbox"]')
        .forEach(el => { el.checked = false; });
  formEl.querySelectorAll('.other-input-wrapper')
        .forEach(w => w.classList.remove('visible'));
  formEl.querySelectorAll('.error')
        .forEach(el => el.classList.remove('error'));
  formEl.querySelectorAll('[data-manual]').forEach(el => delete el.dataset.manual);

  // Limpiar firmas
  if (typeof clearSignature === 'function') {
    clearSignature('wo-firma-rep');
    clearSignature('wo-firma-comprador');
    clearSignature('wo-firma-comprador-2');
  }

  limpiarEvidencia('wo_evidencia_preview');

  // Re-establecer fecha de hoy
  const woDate = document.getElementById('wo_date');
  if (woDate) {
    const today = new Date();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const yyyy = today.getFullYear();
    woDate.value = `${mm}/${dd}/${yyyy}`;
  }
}

/* ════════════════════════════════════════════════════════════
   SUBMIT HANDLER — Work Order
════════════════════════════════════════════════════════════ */

/**
 * Maneja el evento submit del formulario de Orden de Trabajo.
 * Valida, recolecta y envía los datos al webhook configurado en app.js.
 * @param {SubmitEvent} e
 */
async function handleWorkOrderSubmit(e) {
  e.preventDefault();

  const form = e.target;
  const btn  = form.querySelector('.btn-submit');
  const span = btn.querySelector('span');
  const originalLabel = span.textContent;

  // Validación
  if (!validateWorkOrderForm(form)) {
    showToast('Completa los campos obligatorios marcados en rojo.', 'error');
    form.querySelector('.error')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  if (faltaEvidencia('wo_evidencia_preview', ['wo-firma-comprador', 'wo-firma-comprador-2'])) return;

  // Estado de carga
  btn.classList.add('loading');
  span.textContent = 'Enviando…';
  showToast('Procesando Orden de Trabajo… 📡', 'success', 10000);

  const payload = collectWorkOrderData(form);

  try {
    console.log('Enviando Orden de Trabajo a:', APP_CONFIG.webhookUrl);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 35000); // 35s timeout

    const response = await fetch(APP_CONFIG.webhookUrl, {
      method : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body   : JSON.stringify(payload),
      signal : controller.signal,
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      showToast('¡Orden de Trabajo enviada exitosamente! ✅', 'success');
      notifyClient('orden_trabajo', {
        nombre: payload.comprador.nombre,
        telefono: payload.comprador.telefono,
        fechaInstalacion: payload.instalacion.fechaEstimada,
        horario: payload.instalacion.horario,
        metodoPago: payload.pago.metodo,
        inicial: payload.pago.inicial,
        equipos: _equiposTexto(payload.equipos),
        representante: payload.nombre_dealer,
        negocio: payload.negocio_procedencia,
      });
      resetWorkOrderForm(form);
    } else {
      let errorMsg = `HTTP ${response.status}`;
      try {
        const errorData = await response.json();
        if (errorData.message) errorMsg += `: ${errorData.message}`;
      } catch (e) {
        if (response.statusText) errorMsg += `: ${response.statusText}`;
      }
      throw new Error(errorMsg);
    }
  } catch (err) {
    console.error('[WorkOrderForm] Error:', err);
    let msg = err.name === 'AbortError' 
      ? 'La conexión tardó demasiado. Revisa tu internet o intenta de nuevo.' 
      : `Error al enviar. (${err.message})`;
    showToast(msg, 'error', 8000);
  } finally {
    btn.classList.remove('loading');
    span.textContent = originalLabel;
  }
}

/* ════════════════════════════════════════════════════════════
   PRIVATE HELPERS (prefijo _wo para evitar colisiones)
════════════════════════════════════════════════════════════ */

/** Lista legible de equipos seleccionados */
function _equiposTexto(e) {
  const m = [
    [e.suavizadorCasa, 'Tratamiento para toda la casa'], [e.osmosisReversa, 'Ósmosis inversa'],
    [e.aguaAlcalina, 'Agua alcalina'], [e.aguaCiudad, 'Agua de ciudad'], [e.aguaPozo, 'Agua de pozo'],
    [e.otro, e.otro_texto || 'Otro'],
  ];
  return m.filter(x => x[0]).map(x => x[1]).join(', ');
}

/** Obtiene el valor trimmed de un input por ID */
function _woVal(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}

/** Retorna true si un checkbox está marcado */
function _woChecked(id) {
  const el = document.getElementById(id);
  return el ? el.checked : false;
}

/** Obtiene el valor del radio button seleccionado en un grupo */
function _woRadio(formEl, name) {
  const checked = formEl.querySelector(`input[name="${name}"]:checked`);
  return checked ? checked.value : '';
}

// Inicializar canvas de firma de Work Order si existe la función global
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    if (typeof initSignatureCanvas === 'function') {
      initSignatureCanvas('wo-firma-rep', 'btn-limpiar-wo-firma-rep');
      initSignatureCanvas('wo-firma-comprador', 'btn-limpiar-wo-firma-comprador');
      initSignatureCanvas('wo-firma-comprador-2', 'btn-limpiar-wo-firma-comprador-2');
    }
  });
}
