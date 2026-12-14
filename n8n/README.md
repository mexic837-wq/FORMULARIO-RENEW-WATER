# WhatsApp automático al completar la Aplicación de Crédito

1. En n8n: **Import from file** → `whatsapp-credito.json`, y actívalo (Active).
2. Variables de entorno en n8n: `WHATSAPP_TOKEN` (token permanente de WhatsApp Cloud API) y `WHATSAPP_PHONE_NUMBER_ID`.
3. En Meta Business → WhatsApp → Plantillas, crea la plantilla **`aplicacion_credito_recibida`** (categoría Utility, idioma Español):

   > Hola {{1}}, recibimos tu aplicación de crédito con Renew (ref. {{2}}) por {{3}}. Tu representante, {{4}}, se pondrá en contacto contigo para los siguientes pasos. ¡Gracias por confiar en nosotros!

   WhatsApp exige plantilla aprobada para escribir primero a un cliente.
4. Verifica la URL de producción del webhook y colócala en `js/app.js` → `APP_CONFIG.whatsappWebhookUrl`.

El formulario envía solo: referencia, nombre, teléfono, monto, representante, negocio y fecha (nunca SSN, licencia ni foto).
