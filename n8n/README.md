# WhatsApp al CLIENTE (Evolution API) — crédito y orden de trabajo

⚠️ **Este flujo es NUEVO y separado.** El webhook del grupo (`/webhook/formulario`) NO se toca:
el formulario sigue enviándole exactamente lo mismo que antes.

1. En n8n: **Import from file** → `whatsapp-cliente.json` y actívalo. (Es un workflow nuevo; no edites el del grupo.)
2. Variables de entorno de n8n: `EVOLUTION_API_URL` (sin `/` final), `EVOLUTION_INSTANCE`, `EVOLUTION_API_KEY`.
3. El webhook queda en `/webhook/cliente-whatsapp` (= `APP_CONFIG.clienteWebhookUrl` en `js/app.js`).

Un solo webhook atiende ambos formularios según `tipo` (`aplicacion_credito` | `orden_trabajo`).
Solo recibe: tipo, referencia, nombre, teléfono y datos del resumen. Nunca SSN, licencia, tarjeta ni fotos.
