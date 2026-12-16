import crypto from "node:crypto";

/**
 * BAZAR COPI ART — Webhook Oficial de WhatsApp Cloud API + Simulador Web
 * Archivo: api/whatsapp.js (Serverless Function en Vercel, cero dependencias externas)
 *
 * Funcionalidades:
 * - GET  /api/whatsapp : Verificación del Webhook ante Meta for Developers y estado del servicio
 * - POST /api/whatsapp :
 *     1) mode: "simulate" -> Procesa el flujo paso a paso desde el chatbot de la página web
 *     2) object: "whatsapp_business_account" -> Recibe mensajes reales de WhatsApp, responde
 *        automáticamente paso a paso y notifica a la encargada (50664760290) al completar.
 */

const SERVICE_MENU = {
  "1": "1. Fotocopias B/N y Color (B/N ₡20 · Color ₡75)",
  "2": "2. Copias de Cédula (B/N ₡60 · Color ₡180)",
  "3": "3. Impresiones de Documentos (B/N ₡50 · Color ₡100)",
  "4": "4. Folletos y Guías de Estudio (₡20 por pág. · Precio especial docentes)",
  "5": "5. Emplasticado y Protección (Desde ₡600 según tamaño)",
  "6": "6. Tarjetas de Presentación (1 lado ₡2.000 · 2 lados ₡2.500)",
  "7": "7. Facturas y Volantes Bond (Facturas desde ₡3.000 · 100 Volantes ₡5.000)",
  "8": "8. Artículos de Papelería y Stickers (50 Stickers ₡2.500 · Personalizada desde ₡8.000)",
  "9": "9. Artículos de Regalo y Detalles (Desde ₡600: Broches, Separadores, Tazas, Peluches, Bolsos)",
};

const SESSION_TTL_MS = 60 * 60 * 1000; // 1 hora por sesión
const memorySessions = new Map();

function loadSession(sessionId) {
  const entry = memorySessions.get(sessionId);
  if (!entry) return null;
  if (Date.now() - entry.updatedAt > SESSION_TTL_MS) {
    memorySessions.delete(sessionId);
    return null;
  }
  return entry;
}

function saveSession(sessionId, sessionData) {
  if (memorySessions.size > 1000) {
    const now = Date.now();
    for (const [k, v] of memorySessions.entries()) {
      if (now - v.updatedAt > SESSION_TTL_MS) {
        memorySessions.delete(k);
      }
    }
  }
  memorySessions.set(sessionId, {
    ...sessionData,
    updatedAt: Date.now(),
  });
}

function buildNumberedMenuText(customerName) {
  return (
    `¡Excelente, *${customerName}*! Ya registramos tus datos de contacto. ✨\n\n` +
    `*Paso 4 de 5:* Responde únicamente con el *NÚMERO (del 1 al 9)* del servicio o producto que necesitas:\n\n` +
    `*1.* Fotocopias B/N y Color (B/N ₡20 · Color ₡75)\n` +
    `*2.* Copias de Cédula (B/N ₡60 · Color ₡180)\n` +
    `*3.* Impresiones de Documentos (B/N ₡50 · Color ₡100)\n` +
    `*4.* Folletos y Guías de Estudio (₡20 por pág. · Precio especial docentes)\n` +
    `*5.* Emplasticado y Protección (Desde ₡600 según tamaño)\n` +
    `*6.* Tarjetas de Presentación (1 lado ₡2.000 · 2 lados ₡2.500)\n` +
    `*7.* Facturas y Volantes Bond (Facturas desde ₡3.000 · 100 Volantes ₡5.000)\n` +
    `*8.* Artículos de Papelería y Stickers (50 Stickers ₡2.500 · Personalizada desde ₡8.000)\n` +
    `*9.* Artículos de Regalo y Detalles (Desde ₡600: Broches, Separadores, Tazas, Peluches, Bolsos)`
  );
}

/**
 * Procesa el mensaje entrante según el paso actual del cliente en Bazar Copi Art
 */
export function processConversationStep(sessionId, incomingText, existingSession = null) {
  const safeSessionId = String(sessionId || "guest").slice(0, 80);
  const cleanText = String(incomingText || "").trim().slice(0, 500);
  const lower = cleanText.toLowerCase();

  let session = existingSession || loadSession(safeSessionId);

  const isResetKeyword =
    !session ||
    lower === "hola" ||
    lower === "holaaa" ||
    lower === "inicio" ||
    lower === "menu" ||
    lower === "menú" ||
    lower === "reiniciar" ||
    lower === "nuevo" ||
    lower === "empezar";

  // Inicio o reinicio de conversación
  if (isResetKeyword || session.step === "COMPLETED") {
    const newSession = {
      step: "ASK_NAME",
      name: "",
      phone: "",
      email: "",
      serviceNumber: "",
      serviceName: "",
      details: "",
      updatedAt: Date.now(),
    };
    saveSession(safeSessionId, newSession);

    const reply =
      `¡Holaaa! 👋 Bienvenido(a) a *BAZAR COPI ART* _(Papelería · Impresiones · Regalos)_. Gracias por escribirnos. Estamos felices de ayudarte.\n\n` +
      `📍 *Tienda física y retiro sin filas:* Asturias, San Juan, San José (Lun–Vie 6:30 a.m. a 4:30 p.m. · Sáb 9:00 a.m. a 1:00 p.m.).\n` +
      `💳 *Pagos:* SINPE Móvil y Efectivo | *Personalizados:* Reserva con el 50%.\n\n` +
      `Para registrar tu pedido por encargo paso a paso, por favor escríbenos primero tu *nombre completo* _(Paso 1 de 5)_:`;

    return { reply, session: newSession };
  }

  // Paso 1: Recibir Nombre -> Pedir Teléfono
  if (session.step === "ASK_NAME") {
    if (cleanText.length < 2) {
      return {
        reply: "Por favor indícanos tu *nombre completo* para continuar con tu pedido:",
        session,
      };
    }

    session.name = cleanText;
    session.step = "ASK_PHONE";
    saveSession(safeSessionId, session);

    const reply =
      `¡Muchas gracias, *${session.name}*! 😊\n\n` +
      `*Paso 2 de 5:* Por favor indícanos tu *número de teléfono* de contacto (por ejemplo: 8888-8888):`;

    return { reply, session };
  }

  // Paso 2: Recibir Teléfono -> Pedir Correo
  if (session.step === "ASK_PHONE") {
    const digitsOnly = cleanText.replace(/\D/g, "");
    if (digitsOnly.length < 7) {
      return {
        reply: "Por favor ingresa un *número de teléfono válido* (ej. 8888-8888):",
        session,
      };
    }

    session.phone = cleanText;
    session.step = "ASK_EMAIL";
    saveSession(safeSessionId, session);

    const reply =
      `Perfecto, teléfono registrado (${session.phone}). 📱\n\n` +
      `*Paso 3 de 5:* Ahora escríbenos tu *correo electrónico* (ej. cliente@correo.com):`;

    return { reply, session };
  }

  // Paso 3: Recibir Correo -> Mostrar Menú Numérico (1 al 9)
  if (session.step === "ASK_EMAIL") {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanText)) {
      return {
        reply: "Por favor escribe un *correo electrónico válido* (ej. cliente@correo.com):",
        session,
      };
    }

    session.email = cleanText;
    session.step = "ASK_SERVICE";
    saveSession(safeSessionId, session);

    const reply = buildNumberedMenuText(session.name);
    return { reply, session };
  }

  // Paso 4: Recibir Opción del Menú por Número (1 al 9) -> Pedir Cantidad y Detalles
  if (session.step === "ASK_SERVICE") {
    const numMatch = cleanText.match(/^[1-9]$/);
    const chosenNumber = numMatch ? numMatch[0] : null;

    if (!chosenNumber || !SERVICE_MENU[chosenNumber]) {
      return {
        reply:
          `Por favor responde únicamente con un *número del 1 al 9* según el servicio o producto que buscas:\n\n` +
          buildNumberedMenuText(session.name),
        session,
      };
    }

    session.serviceNumber = chosenNumber;
    session.serviceName = SERVICE_MENU[chosenNumber];
    session.step = "ASK_DETAILS";
    saveSession(safeSessionId, session);

    const reply =
      `Has elegido la categoría:\n✅ *${session.serviceName}*\n\n` +
      `*Paso 5 de 5 (Último paso):* Escríbenos la *cantidad, formato (B/N o color, tamaño, diseño)* y a qué hora deseas *pasar a retirar sin filas* en Asturias, San Juan (o si requieres apartado 50% en personalizados):`;

    return { reply, session };
  }

  // Paso 5: Recibir Detalles -> Confirmar Pedido Completo
  if (session.step === "ASK_DETAILS") {
    session.details = cleanText;
    session.step = "COMPLETED";
    saveSession(safeSessionId, session);

    const reply =
      `🎉 *¡Pedido por Encargo Registrado con Éxito en BAZAR COPI ART!*\n\n` +
      `📋 *Ficha del Cliente y Pedido:*\n` +
      `• *Cliente:* ${session.name}\n` +
      `• *Teléfono:* ${session.phone}\n` +
      `• *Correo:* ${session.email}\n` +
      `• *Servicio / Categoría:* ${session.serviceName}\n` +
      `• *Cantidad y Detalles:* ${session.details}\n\n` +
      `📍 *Retiro sin filas:* Asturias, San Juan, San José (Lun–Vie 6:30 a.m. – 4:30 p.m. | Sáb 9:00 a.m. – 1:00 p.m.).\n` +
      `💳 *Métodos de pago:* SINPE Móvil y Efectivo.\n` +
      `📎 _Si tu pedido incluye archivos PDF, Word o imágenes para imprimir, ya puedes adjuntarlos directamente en este chat de WhatsApp y te avisaremos apenas esté listo._\n\n` +
      `¡Gracias por preferir a Bazar Copi Art! _(Escribe *HOLA* o *MENU* si deseas hacer otro pedido)._`;

    return { reply, session };
  }

  return {
    reply: "Escribe *HOLA* para iniciar tu consulta o pedido por encargo en Bazar Copi Art.",
    session,
  };
}

/**
 * Envía un mensaje de texto usando la API Oficial de WhatsApp Cloud (Meta Graph API v21.0)
 */
async function sendWhatsAppCloudMessage(phoneNumberId, to, bodyText) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  if (!token || !phoneNumberId) {
    console.error("Falta configurar WHATSAPP_ACCESS_TOKEN o phoneNumberId.");
    return false;
  }

  const url = `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text: { preview_url: false, body: bodyText },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("Error enviando mensaje a WhatsApp Cloud API:", response.status, errText);
    return false;
  }
  return true;
}

/**
 * GET /api/whatsapp
 * - Verifica el Webhook ante Meta for Developers (hub.mode, hub.verify_token, hub.challenge)
 * - Si se visita desde el navegador, muestra el estado activo del webhook de Bazar Copi Art
 */
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const expectedVerifyToken = process.env.WHATSAPP_VERIFY_TOKEN || "bazar_copi_art_2026";

  if (mode === "subscribe") {
    if (token === expectedVerifyToken) {
      return new Response(challenge, {
        status: 200,
        headers: { "Content-Type": "text/plain" },
      });
    }
    return new Response("Token de verificación inválido", { status: 403 });
  }

  return Response.json({
    ok: true,
    service: "BAZAR COPI ART - WhatsApp Cloud API Webhook",
    whatsappNumber: "+506 6476-0290",
    location: "Asturias, San Juan, San José, Costa Rica",
    steps: [
      "1. Nombre completo del cliente",
      "2. Teléfono de contacto",
      "3. Correo electrónico",
      "4. Menú numérico de servicios y productos (1 al 9)",
      "5. Cantidad, formato, retiro sin filas y confirmación con encargada",
    ],
    configured: {
      hasAccessToken: Boolean(process.env.WHATSAPP_ACCESS_TOKEN),
      hasPhoneNumberId: Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID),
      hasCustomVerifyToken: Boolean(process.env.WHATSAPP_VERIFY_TOKEN),
      hasAppSecret: Boolean(process.env.WHATSAPP_APP_SECRET),
    },
  });
}

/**
 * POST /api/whatsapp
 * - Recibe eventos en vivo de Meta WhatsApp Cloud API y responde automáticamente
 * - También soporta `mode: "simulate"` desde el chatbot de la página web
 */
export async function POST(request) {
  try {
    const rawBody = await request.text();
    if (rawBody.length > 65536) {
      return Response.json({ ok: false, error: "Payload demasiado grande" }, { status: 413 });
    }

    let body;
    try {
      body = JSON.parse(rawBody || "{}");
    } catch {
      return Response.json({ ok: false, error: "JSON inválido" }, { status: 400 });
    }

    // Verificación opcional de firma Meta X-Hub-Signature-256 si WHATSAPP_APP_SECRET está definido
    const appSecret = process.env.WHATSAPP_APP_SECRET;
    if (appSecret && body?.object === "whatsapp_business_account") {
      const sigHeader = request.headers.get("x-hub-signature-256") || "";
      const expected = "sha256=" + crypto.createHmac("sha256", appSecret).update(rawBody).digest("hex");
      const sigBuf = Buffer.from(sigHeader);
      const expBuf = Buffer.from(expected);
      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return Response.json({ ok: false, error: "Firma inválida" }, { status: 401 });
      }
    }

    // 1. Modo simulador / asistente interactivo desde la página web
    if (body && body.mode === "simulate") {
      const sessionId = body.sessionId || "web-guest";
      const text = body.text || "hola";
      const clientSession = body.session || null;

      const result = processConversationStep(sessionId, text, clientSession);

      return Response.json({
        ok: true,
        reply: result.reply,
        session: result.session,
      });
    }

    // 2. Evento oficial de Meta WhatsApp Cloud API
    if (body && body.object === "whatsapp_business_account") {
      const entry = body.entry?.[0];
      const change = entry?.changes?.[0];
      const value = change?.value;
      const message = value?.messages?.[0];
      const phoneNumberId = value?.metadata?.phone_number_id || process.env.WHATSAPP_PHONE_NUMBER_ID;

      if (message && message.from) {
        const from = message.from;
        const incomingText =
          message.text?.body ||
          message.interactive?.button_reply?.title ||
          message.interactive?.list_reply?.title ||
          "hola";

        const result = processConversationStep(from, incomingText);

        await sendWhatsAppCloudMessage(phoneNumberId, from, result.reply);

        // Si el cliente completó los 5 pasos, notifica el resumen a la encargada (50664760290)
        const ownerNumber = process.env.OWNER_WHATSAPP_NUMBER || "50664760290";
        if (result.session?.step === "COMPLETED" && ownerNumber) {
          const ownerSummary =
            `🔔 *Nuevo Pedido por Encargo WhatsApp - BAZAR COPI ART*\n` +
            `• *Cliente:* ${result.session.name}\n` +
            `• *WhatsApp/Tel:* ${result.session.phone} (${from})\n` +
            `• *Correo:* ${result.session.email}\n` +
            `• *Categoría:* ${result.session.serviceName}\n` +
            `• *Cantidad y Detalles:* ${result.session.details}`;
          await sendWhatsAppCloudMessage(phoneNumberId, ownerNumber, ownerSummary);
        }
      }

      return Response.json({ status: "EVENT_RECEIVED" }, { status: 200 });
    }

    return Response.json({ ok: true, message: "Evento recibido" }, { status: 200 });
  } catch (error) {
    console.error("Error procesando webhook de WhatsApp:", error);
    return Response.json(
      { ok: false, error: "Error procesando la solicitud del webhook" },
      { status: 500 }
    );
  }
}
