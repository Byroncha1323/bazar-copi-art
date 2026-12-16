/* ==========================================================================
   BAZAR COPI ART — Lógica Principal, Asistente Dual WhatsApp y CRM Interno
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const WHATSAPP_PHONE = "50664760290";
  const WHATSAPP_BASE_URL = `https://wa.me/${WHATSAPP_PHONE}`;
  const STORAGE_ORDER_KEY = "bazar_copi_art_saved_order_v2";
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /**
   * Escapa caracteres HTML en textos ingresados por el usuario
   */
  function escapeHTML(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /**
   * Convierte formato básico de WhatsApp (*negrita*, _cursiva_, saltos) a HTML seguro
   */
  function formatWhatsAppTextToHTML(rawText) {
    return escapeHTML(rawText)
      .replace(/\*([^*\n]+)\*/g, "<strong>$1</strong>")
      .replace(/_([^_\n]+)_/g, "<em>$1</em>")
      .replace(/\n/g, "<br>");
  }

  /**
   * Genera URL hacia WhatsApp oficial de Bazar Copi Art o hacia un cliente específico
   */
  function buildWhatsAppUrl(text, customPhone = "") {
    let targetPhone = WHATSAPP_PHONE;
    if (customPhone) {
      const digits = String(customPhone).replace(/\D/g, "");
      if (digits.length === 8) targetPhone = "506" + digits;
      else if (digits.length >= 10) targetPhone = digits;
    }
    const base = `https://wa.me/${targetPhone}`;
    if (!text) return base;
    return `${base}?text=${encodeURIComponent(text)}`;
  }

  /**
   * Guarda en localStorage el último borrador de pedido y sincroniza el botón flotante
   */
  function saveOrderToPageMemory(orderText) {
    if (!orderText) return;
    try {
      localStorage.setItem(STORAGE_ORDER_KEY, orderText);
    } catch {
      // Ignorar si el navegador bloquea storage
    }
    const floatLink = document.getElementById("whatsappFloatLink");
    if (floatLink) {
      floatLink.href = buildWhatsAppUrl(orderText);
    }
  }

  // Restaurar último borrador en el botón flotante si existe
  try {
    const savedDraft = localStorage.getItem(STORAGE_ORDER_KEY);
    if (savedDraft) {
      const floatLink = document.getElementById("whatsappFloatLink");
      if (floatLink) floatLink.href = buildWhatsAppUrl(savedDraft);
    }
  } catch {
    // Ignorar
  }

  async function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback abajo
      }
    }
    try {
      const temp = document.createElement("textarea");
      temp.value = text;
      temp.style.position = "fixed";
      temp.style.left = "-9999px";
      document.body.appendChild(temp);
      temp.select();
      const ok = document.execCommand("copy");
      temp.remove();
      return ok;
    } catch {
      return false;
    }
  }

  /* 1. Año actual en el footer */
  const yearEl = document.getElementById("currentYear");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  /* 2. Menú móvil */
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");

  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* 3. Estado en vivo del horario de atención de Bazar Copi Art */
  const statusDot = document.getElementById("statusDot");
  const statusText = document.getElementById("statusText");

  function updateStoreStatus() {
    if (!statusDot || !statusText) return;

    const now = new Date();
    const day = now.getDay(); // 0 = Domingo, 1..5 = Lun-Vie, 6 = Sábado
    const minutes = now.getHours() * 60 + now.getMinutes();

    let isOpen = false;
    let message = "";

    if (day >= 1 && day <= 5) {
      // Lunes a Viernes: 6:30 a.m. (390) a 4:30 p.m. (990)
      isOpen = minutes >= 390 && minutes < 990;
      message = isOpen
        ? "Abierto ahora · Lun–Vie hasta las 4:30 p.m. (Asturias, San Juan)"
        : "Cerrado ahora · Lun–Vie de 6:30 a.m. a 4:30 p.m.";
    } else if (day === 6) {
      // Sábados: 9:00 a.m. (540) a 1:00 p.m. (780)
      isOpen = minutes >= 540 && minutes < 780;
      message = isOpen
        ? "Abierto ahora · Sábados hasta la 1:00 p.m. (Retiro sin filas)"
        : "Cerrado ahora · Sábados de 9:00 a.m. a 1:00 p.m.";
    } else {
      isOpen = false;
      message = "Domingo: recibimos encargos por WhatsApp para retirar el lunes";
    }

    statusDot.classList.toggle("open", isOpen);
    statusDot.classList.toggle("closed", !isOpen);
    statusText.textContent = message;
  }

  updateStoreStatus();
  setInterval(updateStoreStatus, 60000);

  /* 4. Filtro de catálogo de servicios y precios */
  const filterButtons = document.querySelectorAll(".filter-btn");
  const serviceCards = document.querySelectorAll(".service-card");

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;

      filterButtons.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");

      serviceCards.forEach((card) => {
        const match = filter === "all" || card.dataset.category === filter;
        card.classList.toggle("hidden", !match);
      });
    });
  });

  /* 4b. Selección directa desde tarjetas del catálogo hacia el formulario y localStorage */
  const cardSelectButtons = document.querySelectorAll(".btn-card-select");
  const serviceSelect = document.getElementById("serviceType");
  const orderDetailsInput = document.getElementById("orderDetails");
  const contactSection = document.getElementById("contacto");

  cardSelectButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const label = btn.getAttribute("data-category-label");
      if (serviceSelect && label) {
        serviceSelect.value = label;
        saveOrderToPageMemory(
          `Hola Bazar Copi Art ✨, me gustaría consultar o encargar: ${label}`
        );
      }
      if (contactSection) {
        contactSection.scrollIntoView({ behavior: "smooth" });
      }
      if (orderDetailsInput) {
        setTimeout(() => orderDetailsInput.focus(), 400);
      }
    });
  });

  /* 4c. Copiar dirección en la sección de Ubicación */
  const copyAddressBtn = document.getElementById("copyAddressBtn");
  const copyAddressFeedback = document.getElementById("copyAddressFeedback");
  const STORE_FULL_ADDRESS =
    "Bazar Copi Art — Asturias, San Juan, San José, Costa Rica | Google Maps: https://www.google.com/maps/place/San+Jos%C3%A9,+San+Juan,+Asturias/@9.9683717,-84.0588554,16.91z/data=!4m6!3m5!1s0x8fa0e4f67613bc4b:0xefb8e1292a5672b9!8m2!3d9.9671857!4d-84.0610105!16s%2Fg%2F1th82_z6?hl=es";

  if (copyAddressBtn) {
    copyAddressBtn.addEventListener("click", async () => {
      const copied = await copyTextToClipboard(STORE_FULL_ADDRESS);
      if (copyAddressFeedback) {
        copyAddressFeedback.textContent = copied
          ? "✅ Dirección y enlace de Google Maps copiados al portapapeles."
          : "Asturias, San Juan, San José, Costa Rica.";
      }
    });
  }

  /* 5. Pestañas de Calidad y Compromiso */
  const qTabs = document.querySelectorAll(".q-tab");
  const qPanels = document.querySelectorAll(".q-panel");

  qTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const targetId = `panel-${tab.dataset.qtab}`;

      qTabs.forEach((t) => t.classList.remove("active"));
      qPanels.forEach((p) => p.classList.remove("active"));

      tab.classList.add("active");
      const targetPanel = document.getElementById(targetId);
      if (targetPanel) targetPanel.classList.add("active");
    });
  });

  /* 6. Formulario rápido para preparar pedido, guardar en CRM y abrir WhatsApp */
  const orderForm = document.getElementById("whatsappOrderForm");
  const formFeedback = document.getElementById("formFeedback");
  let lastOrderSubmitAt = 0;

  if (orderForm) {
    orderForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const hpInput = document.getElementById("orderCompany");
      if (hpInput && hpInput.value.trim() !== "") {
        return; // Bloqueo silencioso antispam (honeypot)
      }

      const now = Date.now();
      if (now - lastOrderSubmitAt < 4000) {
        if (formFeedback) {
          formFeedback.className = "form-feedback is-error";
          formFeedback.textContent = "Por favor espera unos segundos antes de enviar otro pedido.";
        }
        return;
      }

      const nameEl = document.getElementById("customerName");
      const serviceEl = document.getElementById("serviceType");
      const detailsEl = document.getElementById("orderDetails");

      [nameEl, serviceEl, detailsEl].forEach((el) => {
        if (el) {
          el.classList.remove("input-invalid");
          el.removeAttribute("aria-invalid");
        }
      });

      const name = (nameEl?.value || "").trim();
      const service = serviceEl?.value || "";
      const details = (detailsEl?.value || "").trim();

      if (name.length < 2) {
        nameEl?.classList.add("input-invalid");
        nameEl?.setAttribute("aria-invalid", "true");
        nameEl?.focus();
        if (formFeedback) {
          formFeedback.className = "form-feedback is-error";
          formFeedback.textContent = "Por favor escribe tu nombre completo (mínimo 2 caracteres).";
        }
        return;
      }

      if (details.length < 5) {
        detailsEl?.classList.add("input-invalid");
        detailsEl?.setAttribute("aria-invalid", "true");
        detailsEl?.focus();
        if (formFeedback) {
          formFeedback.className = "form-feedback is-error";
          formFeedback.textContent = "Indícanos cantidad, formato o hora de retiro (mínimo 5 caracteres).";
        }
        return;
      }

      lastOrderSubmitAt = now;

      const formattedMessage =
        `Hola Bazar Copi Art ✨, mi nombre es ${name}.\n` +
        `• Servicio / Producto: ${service}\n` +
        `• Detalles: ${details}`;

      saveOrderToPageMemory(formattedMessage);
      addAdminOrderRecord({
        name,
        phone: "Por WhatsApp",
        email: "-",
        category: service,
        details,
        source: "Formulario Web",
        pay: details.toLowerCase().includes("efectivo") ? "Efectivo" : "SINPE Móvil",
        status: details.toLowerCase().includes("50%") || details.toLowerCase().includes("apart")
          ? "Apartado 50%"
          : "Pendiente",
      });

      const copied = await copyTextToClipboard(formattedMessage);

      if (formFeedback) {
        formFeedback.className = "form-feedback is-success";
        formFeedback.textContent = copied
          ? "✅ Pedido guardado en CRM y copiado. Abriendo WhatsApp oficial..."
          : "✅ Pedido registrado. Abriendo WhatsApp oficial de Bazar Copi Art...";
      }

      window.open(buildWhatsAppUrl(formattedMessage), "_blank", "noopener,noreferrer");
    });
  }

  /* 7. Asistente Virtual Dual: Preguntas Frecuentes (FAQ) + Contención de Crisis */
  const chatbotMessages = document.getElementById("chatbotMessages");
  const chatbotForm = document.getElementById("chatbotForm");
  const chatbotInput = document.getElementById("chatbotInput");
  const chatbotReset = document.getElementById("chatbotReset");
  const faqChips = document.querySelectorAll(".faq-chip");

  const FAQ_DATA = {
    horario: {
      question: "¿Cuál es el horario de atención y los domingos?",
      answer:
        "Nuestro horario de atención en <strong>Asturias, San Juan, San José</strong> es:<br>" +
        "• <strong>Lunes a Viernes:</strong> 6:30 a.m. – 4:30 p.m.<br>" +
        "• <strong>Sábados:</strong> 9:00 a.m. – 1:00 p.m.<br>" +
        "• <strong>Domingos:</strong> Cerrado para retiros físicos, pero recibimos tus archivos y encargos por WhatsApp para tenerlos listos el lunes.",
    },
    impresiones: {
      question: "¿Cuánto cuestan las copias, impresiones, cédulas y folletos?",
      answer:
        "Manejamos precios súper accesibles en colones (₡):<br>" +
        "• <strong>Fotocopias:</strong> Blanco y negro ₡20 | Color ₡75<br>" +
        "• <strong>Copias de cédula:</strong> Blanco y negro ₡60 | Color ₡180<br>" +
        "• <strong>Impresiones:</strong> Blanco y negro ₡50 | Color ₡100<br>" +
        "• <strong>Folletos y guías:</strong> ₡20 por página (contamos con <strong>precio especial para docentes</strong>).",
    },
    encargo: {
      question: "¿Cómo funciona el pedido por encargo y retiro sin filas?",
      answer:
        "¡Es facilísimo! 🚶✨<br>" +
        "1. Completas el pedido paso a paso aquí mismo o nos envías tus documentos por WhatsApp (<strong>+506 6476-0290</strong>).<br>" +
        "2. Nosotros imprimimos, emplasticamos o alistamos tus artículos y te avisamos.<br>" +
        "3. <strong>Pasas únicamente a retirar sin hacer filas</strong> en nuestro local en Asturias, San Juan (o coordinamos mensajería/Uber Flash si lo requieres).",
    },
    ubicacion: {
      question: "¿Dónde están ubicados y cómo llego con Google Maps?",
      answer:
        "Estamos ubicados en <strong>Asturias, San Juan, San José, Costa Rica</strong>.<br>" +
        "• <strong>Retiros en tienda:</strong> Lun–Vie 6:30 a.m. – 4:30 p.m. y Sábados 9:00 a.m. – 1:00 p.m.<br>" +
        '• <a href="https://www.google.com/maps/place/San+Jos%C3%A9,+San+Juan,+Asturias/@9.9683717,-84.0588554,16.91z/data=!4m6!3m5!1s0x8fa0e4f67613bc4b:0xefb8e1292a5672b9!8m2!3d9.9671857!4d-84.0610105!16s%2Fg%2F1th82_z6?hl=es" target="_blank" rel="noopener noreferrer" class="inline-map-link"><strong>🗺️ Ver ubicación exacta en Google Maps</strong></a>',
    },
    pagos: {
      question: "¿Qué métodos de pago aceptan y piden adelanto del 50%?",
      answer:
        "• <strong>Métodos de pago:</strong> Aceptamos <strong>SINPE Móvil</strong> y <strong>Efectivo</strong>.<br>" +
        "• <strong>Trabajos personalizados (50%):</strong> En tarjetas de presentación, facturas, stickers o papelería personalizada puedes reservar tu pedido abonando el <strong>50%</strong> y cancelar el resto contra entrega.",
    },
    negocios: {
      question: "¿Hacen tarjetas de presentación, facturas, volantes y emplasticados?",
      answer:
        "¡Claro que sí! Soluciones completas para profesionales y emprendimientos:<br>" +
        "• <strong>Emplasticado térmico:</strong> Desde ₡600 según tamaño (carné, cédula, carta, oficio).<br>" +
        "• <strong>Tarjetas de presentación:</strong> Un solo lado ₡2.000 | Ambos lados ₡2.500.<br>" +
        "• <strong>Facturas:</strong> Desde ₡3.000 según diseño.<br>" +
        "• <strong>Volantes Papel Bond (100 unidades):</strong> ₡5.000.",
    },
    regalos: {
      question: "¿Qué artículos de regalo, stickers y papelería tienen?",
      answer:
        "Contamos con detalles listos para regalar y papelería creativa:<br>" +
        "• <strong>Broches:</strong> Pequeños ₡600 | Grandes ₡1.000<br>" +
        "• <strong>Separadores de libros:</strong> ₡1.500<br>" +
        "• <strong>Tazas de regalo:</strong> ₡1.700<br>" +
        "• <strong>Peluches:</strong> Desde ₡2.500 en adelante<br>" +
        "• <strong>Bolsos de tela:</strong> ₡3.000<br>" +
        "• <strong>Stickers personalizados (50 uds):</strong> ₡2.500<br>" +
        "• <strong>Papelería personalizada:</strong> Desde ₡8.000.",
    },
  };

  function getDirectContactFollowupHTML(questionContext = "") {
    const waHref = buildWhatsAppUrl(
      questionContext
        ? `Hola Bazar Copi Art, tengo una consulta sobre: ${questionContext}`
        : "Hola Bazar Copi Art, me gustaría enviar un archivo o recibir atención personalizada."
    );
    return `
      <div class="chat-direct-followup">
        <p>¿Deseas enviar un documento para imprimir o hablar con nuestra encargada?</p>
        <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="chat-wa-link">
          💬 Contactar por WhatsApp (+506 6476-0290)
        </a>
      </div>
    `;
  }

  function appendChatMessage(role, htmlContent, includeFollowup = false, questionContext = "") {
    if (!chatbotMessages) return;

    const msgDiv = document.createElement("div");
    msgDiv.className = `chat-msg ${role}`;

    const bubbleDiv = document.createElement("div");
    bubbleDiv.className = "chat-bubble";
    bubbleDiv.innerHTML =
      htmlContent + (includeFollowup ? getDirectContactFollowupHTML(questionContext) : "");

    msgDiv.appendChild(bubbleDiv);
    chatbotMessages.appendChild(msgDiv);
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
  }

  function matchFreeTextQuestion(rawText) {
    const text = rawText.toLowerCase();

    // Detección y contención de quejas o de las 4 crisis críticas
    if (
      text.includes("queja") ||
      text.includes("reclamo") ||
      text.includes("molest") ||
      text.includes("mal servicio") ||
      text.includes("problema") ||
      text.includes("error en")
    ) {
      return (
        "Lamentamos sinceramente cualquier inconveniente con tu pedido o atención en <strong>Bazar Copi Art</strong>. 🙏<br><br>" +
        "Respaldamos cada impresión y encargo con nuestra garantía de revisión en menos de 24 horas. Escríbenos directo al <strong>WhatsApp +506 6476-0290</strong> para que la encargada te brinde solución prioritaria hoy mismo."
      );
    }
    if (text.includes("video") || text.includes("viral") || text.includes("comentario")) {
      return (
        "Agradecemos que nos lo comentes. En <strong>Bazar Copi Art</strong> escuchamos con respeto y transparencia cada opinión en redes sociales. ✨<br><br>" +
        "Ya atendemos cada caso de forma directa en menos de 24 horas y verificamos previamente el formato y acabado de todos nuestros encargos personalizados."
      );
    }
    if (
      text.includes("inapropiad") ||
      text.includes("groser") ||
      text.includes("asistente") ||
      text.includes("bot") ||
      text.includes("mala respuesta")
    ) {
      return (
        "Te ofrecemos una disculpa sincera si alguna respuesta automática del asistente fue confusa o poco cálida. 🙏<br><br>" +
        "Escalamos de inmediato tu consulta a nuestra encargada en el WhatsApp <strong>+506 6476-0290</strong> para atenderte personalmente y cotizarte con total exactitud."
      );
    }
    if (
      text.includes("datos") ||
      text.includes("filtracion") ||
      text.includes("filtración") ||
      text.includes("privacidad") ||
      text.includes("seguridad") ||
      text.includes("archivo")
    ) {
      return (
        "En <strong>Bazar Copi Art</strong> cuidamos tus datos de contacto y los documentos que nos envías a imprimir bajo estricta confidencialidad. 🔒<br><br>" +
        "Nunca almacenamos datos bancarios ni compartimos tus archivos con terceros. Si deseas revisar o eliminar tu registro de cliente, escríbenos por WhatsApp y lo procesamos de inmediato."
      );
    }
    if (
      text.includes("proveedor") ||
      text.includes("dejo de operar") ||
      text.includes("dejó de operar") ||
      text.includes("retraso") ||
      text.includes("desabasto")
    ) {
      return (
        "Comprendemos tu inquietud. Si un proveedor externo de insumos o regalos presenta inconvenientes, en <strong>Bazar Copi Art</strong> respaldamos el 100% de tu pedido o anticipo del 50%. 💛<br><br>" +
        "Contamos con proveedores alternos certificados, cambio inmediato por otro artículo disponible o reembolso íntegro vía SINPE Móvil en menos de 24 horas."
      );
    }
    if (
      text.includes("gracias") ||
      text.includes("adios") ||
      text.includes("adiós") ||
      text.includes("hasta luego")
    ) {
      return (
        "¡Muchas gracias por escribir a <strong>Bazar Copi Art</strong>! ✨ Estamos en Asturias, San Juan para servirte cuando necesites impresiones, papelería o un regalo especial."
      );
    }
    if (
      text.includes("horario") ||
      text.includes("hora") ||
      text.includes("abierto") ||
      text.includes("abren") ||
      text.includes("cierran") ||
      text.includes("domingo") ||
      text.includes("sabado") ||
      text.includes("sábado")
    ) {
      return FAQ_DATA.horario.answer;
    }
    if (
      text.includes("impresion") ||
      text.includes("impresión") ||
      text.includes("copia") ||
      text.includes("cedula") ||
      text.includes("cédula") ||
      text.includes("folleto") ||
      text.includes("docente") ||
      text.includes("profe")
    ) {
      return FAQ_DATA.impresiones.answer;
    }
    if (
      text.includes("tarjeta") ||
      text.includes("factura") ||
      text.includes("volante") ||
      text.includes("emplastic")
    ) {
      return FAQ_DATA.negocios.answer;
    }
    if (
      text.includes("regalo") ||
      text.includes("taza") ||
      text.includes("peluche") ||
      text.includes("bolso") ||
      text.includes("broche") ||
      text.includes("separador") ||
      text.includes("sticker") ||
      text.includes("papeleria") ||
      text.includes("papelería")
    ) {
      return FAQ_DATA.regalos.answer;
    }
    if (
      text.includes("sinpe") ||
      text.includes("pago") ||
      text.includes("pagar") ||
      text.includes("efectivo") ||
      text.includes("apartado") ||
      text.includes("50%")
    ) {
      return FAQ_DATA.pagos.answer;
    }
    if (
      text.includes("ubicacion") ||
      text.includes("ubicación") ||
      text.includes("direccion") ||
      text.includes("dirección") ||
      text.includes("donde") ||
      text.includes("dónde") ||
      text.includes("mapa") ||
      text.includes("asturias") ||
      text.includes("san juan")
    ) {
      return FAQ_DATA.ubicacion.answer;
    }
    if (
      text.includes("encargo") ||
      text.includes("fila") ||
      text.includes("retir") ||
      text.includes("uber") ||
      text.includes("envio") ||
      text.includes("envío")
    ) {
      return FAQ_DATA.encargo.answer;
    }
    if (
      text.includes("precio") ||
      text.includes("costo") ||
      text.includes("cuanto") ||
      text.includes("cuánto")
    ) {
      return (
        "En <strong>Bazar Copi Art</strong> tenemos tarifas transparentes: fotocopias desde <strong>₡20</strong>, impresiones desde <strong>₡50</strong>, copias de cédula desde <strong>₡60</strong>, emplasticados y regalos desde <strong>₡600</strong>, tarjetas desde <strong>₡2.000</strong> y stickers (50 uds) en <strong>₡2.500</strong>."
      );
    }

    return (
      "¡Con gusto te ayudamos! En <strong>Bazar Copi Art</strong> realizamos fotocopias, impresiones, folletos docentes, emplasticados, tarjetas de presentación, facturas, volantes, stickers y regalos. Escribe <strong>PEDIDO</strong> para armar tu encargo paso a paso o contáctanos directo por WhatsApp."
    );
  }

  /* 8. Modo Pedido Paso a Paso (5 niveles sincronizados con /api/whatsapp) */
  const startStepOrderBtn = document.getElementById("startStepOrderBtn");
  let stepBotActive = false;
  let stepSession = null;
  const webSessionId = "web-" + Math.random().toString(36).slice(2, 10);

  const STEP_SERVICE_MENU = {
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

  faqChips.forEach((chip) => {
    if (chip.id === "startStepOrderBtn") return;
    chip.addEventListener("click", () => {
      const key = chip.dataset.faq;
      const item = FAQ_DATA[key];
      if (!item) return;

      stepBotActive = false;
      stepSession = null;

      appendChatMessage("user", escapeHTML(item.question), false);
      setTimeout(() => {
        appendChatMessage("bot", item.answer, true, item.question);
      }, 200);
    });
  });

  function buildWhatsAppOrderText(session) {
    return (
      `Hola Bazar Copi Art ✨, quiero realizar el siguiente pedido por encargo:\n` +
      `• Nombre: ${session.name}\n` +
      `• Teléfono: ${session.phone}\n` +
      `• Correo: ${session.email}\n` +
      `• Servicio / Categoría: ${session.serviceName}\n` +
      `• Cantidad y Detalles: ${session.details}`
    );
  }

  function renderNumberedMenuButtonsHTML() {
    const buttons = Object.entries(STEP_SERVICE_MENU)
      .map(
        ([num, label]) =>
          `<button type="button" class="chat-num-btn" data-menu-num="${num}">${escapeHTML(label)}</button>`
      )
      .join("");
    return `<div class="chat-menu-options">${buttons}</div>`;
  }

  function attachStepBotInteractiveListeners(containerEl, completedSession) {
    containerEl.querySelectorAll(".chat-num-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const num = btn.getAttribute("data-menu-num");
        if (!num) return;
        handleStepBotUserInput(num);
      });
    });

    if (completedSession) {
      const waText = buildWhatsAppOrderText(completedSession);
      const waUrlWithText = buildWhatsAppUrl(waText);
      const sendWaBtn = containerEl.querySelector(".js-send-order-wa");
      const copyOrderBtn = containerEl.querySelector(".js-copy-order-wa");
      const noticeEl = containerEl.querySelector(".js-copied-notice");

      if (sendWaBtn) {
        sendWaBtn.href = waUrlWithText;
        sendWaBtn.addEventListener("click", async (e) => {
          e.preventDefault();
          await copyTextToClipboard(waText);
          if (noticeEl) {
            noticeEl.textContent =
              "✅ ¡Abriendo WhatsApp de Bazar Copi Art (+506 6476-0290) con tu pedido listo!";
          }
          window.open(waUrlWithText, "_blank", "noopener,noreferrer");
        });
      }

      if (copyOrderBtn) {
        copyOrderBtn.addEventListener("click", async () => {
          const copied = await copyTextToClipboard(waText);
          if (noticeEl) {
            noticeEl.textContent = copied
              ? "✅ ¡Ficha copiada al portapapeles! Lista para pegar en WhatsApp."
              : "No se pudo copiar automáticamente.";
          }
        });
      }
    }
  }

  function appendStepBotMessage(htmlContent, extraHTML = "", completedSession = null) {
    if (!chatbotMessages) return;

    const msgDiv = document.createElement("div");
    msgDiv.className = "chat-msg bot";

    const bubbleDiv = document.createElement("div");
    bubbleDiv.className = "chat-bubble";
    bubbleDiv.innerHTML = htmlContent + extraHTML;

    msgDiv.appendChild(bubbleDiv);
    chatbotMessages.appendChild(msgDiv);
    attachStepBotInteractiveListeners(bubbleDiv, completedSession);
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
  }

  function setStepInputPlaceholder(step) {
    if (!chatbotInput) return;
    const map = {
      ASK_NAME: "Paso 1: Escribe tu nombre completo...",
      ASK_PHONE: "Paso 2: Escribe tu número de teléfono (ej. 8888-8888)...",
      ASK_EMAIL: "Paso 3: Escribe tu correo electrónico (ej. maria@correo.com)...",
      ASK_SERVICE: "Paso 4: Escribe un número del 1 al 9 o toca una opción...",
      ASK_DETAILS: "Paso 5: Escribe cantidad, B/N o color y hora de retiro...",
    };
    chatbotInput.placeholder =
      map[step] || "Escribe tu pregunta aquí (ej. copias, horario, SINPE, tazas, tarjetas)...";
  }

  async function finalizeCompletedStepOrder(completedSnapshot) {
    stepBotActive = false;
    setStepInputPlaceholder("IDLE");

    const waFormatted = buildWhatsAppOrderText(completedSnapshot);
    const waDirectUrl = buildWhatsAppUrl(waFormatted);
    saveOrderToPageMemory(waFormatted);

    addAdminOrderRecord({
      name: completedSnapshot.name,
      phone: completedSnapshot.phone,
      email: completedSnapshot.email,
      category: completedSnapshot.serviceName,
      details: completedSnapshot.details,
      source: "Asistente 5 Pasos",
      pay: completedSnapshot.details.toLowerCase().includes("efectivo") ? "Efectivo" : "SINPE Móvil",
      status:
        completedSnapshot.details.toLowerCase().includes("50%") ||
        completedSnapshot.details.toLowerCase().includes("apart")
          ? "Apartado 50%"
          : "Pendiente",
    });

    await copyTextToClipboard(waFormatted);

    // Autollenar formulario de contacto inferior
    const nameInput = document.getElementById("customerName");
    const detailsInput = document.getElementById("orderDetails");
    const cleanServiceOption = completedSnapshot.serviceName.replace(/^\d+\.\s*/, "");
    if (nameInput) nameInput.value = completedSnapshot.name;
    if (serviceSelect && cleanServiceOption) {
      serviceSelect.value = cleanServiceOption;
    }
    if (detailsInput) {
      detailsInput.value = `Tel: ${completedSnapshot.phone} | Correo: ${completedSnapshot.email} | Servicio: ${completedSnapshot.serviceName} | Detalles: ${completedSnapshot.details}`;
    }

    const summaryHTML =
      `🎉 <strong>¡Ficha de Pedido por Encargo Lista para Enviar!</strong><br><br>` +
      `• <strong>Cliente:</strong> ${escapeHTML(completedSnapshot.name)}<br>` +
      `• <strong>Teléfono:</strong> ${escapeHTML(completedSnapshot.phone)}<br>` +
      `• <strong>Correo:</strong> ${escapeHTML(completedSnapshot.email)}<br>` +
      `• <strong>Categoría:</strong> ${escapeHTML(completedSnapshot.serviceName)}<br>` +
      `• <strong>Cantidad y Detalles:</strong> ${escapeHTML(completedSnapshot.details)}<br><br>` +
      `Tu pedido ya quedó registrado en el CRM y copiado. Haz clic abajo para abrir el WhatsApp de <strong>Bazar Copi Art</strong> (+506 6476-0290) con tu solicitud armada:`;

    const actionsHTML = `
      <div class="chat-order-summary-actions">
        <a href="${waDirectUrl}" target="_blank" rel="noopener noreferrer" class="chat-wa-link js-send-order-wa">
          📲 Enviar Pedido Armado a WhatsApp Ahora
        </a>
        <button type="button" class="chat-copy-btn js-copy-order-wa">
          📋 Volver a copiar ficha del pedido
        </button>
        <span class="chat-copied-notice js-copied-notice">✅ Ficha guardada y lista para enviar en WhatsApp</span>
      </div>
    `;

    appendStepBotMessage(summaryHTML, actionsHTML, completedSnapshot);
  }

  async function processLocalOrRemoteStep(userText) {
    const clean = (userText || "").trim();
    const lower = clean.toLowerCase();

    // 1. Intentar procesar con el endpoint serverless POST /api/whatsapp ({ mode: "simulate" })
    if (window.location.protocol.startsWith("http")) {
      try {
        const res = await fetch("/api/whatsapp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "simulate",
            sessionId: webSessionId,
            text: clean,
            session: stepSession,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.ok && data.session) {
            stepSession = data.session;
            if (stepSession.step === "COMPLETED") {
              await finalizeCompletedStepOrder({ ...stepSession });
              return;
            }
            setStepInputPlaceholder(stepSession.step);
            const extraHTML =
              stepSession.step === "ASK_SERVICE" ? renderNumberedMenuButtonsHTML() : "";
            const replyBody =
              stepSession.step === "ASK_SERVICE"
                ? `¡Excelente, <strong>${escapeHTML(stepSession.name)}</strong>! Ya registramos tus datos.<br><br><strong>Paso 4 de 5:</strong> Escribe el <strong>número (del 1 al 9)</strong> o toca el servicio o producto que necesitas:`
                : formatWhatsAppTextToHTML(data.reply);
            appendStepBotMessage(replyBody, extraHTML);
            return;
          }
        }
      } catch {
        // Fallback local abajo si no hay conexión o se ejecuta sin backend
      }
    }

    // 2. Fallback local idéntico al flujo de 5 pasos del servidor
    const isReset =
      !stepSession ||
      lower === "hola" ||
      lower === "holaaa" ||
      lower === "inicio" ||
      lower === "menu" ||
      lower === "menú" ||
      lower === "reiniciar" ||
      lower === "nuevo" ||
      lower === "empezar";

    if (isReset || stepSession.step === "COMPLETED") {
      stepSession = {
        step: "ASK_NAME",
        name: "",
        phone: "",
        email: "",
        serviceNumber: "",
        serviceName: "",
        details: "",
      };
      setStepInputPlaceholder("ASK_NAME");
      appendStepBotMessage(
        "¡Perfecto! Vamos a preparar tu pedido por encargo paso a paso para <strong>Bazar Copi Art</strong>. 📝✨<br><br>" +
          "<strong>Paso 1 de 5:</strong> Por favor escribe tu <strong>nombre completo</strong>:"
      );
      return;
    }

    if (stepSession.step === "ASK_NAME") {
      if (clean.length < 2) {
        appendStepBotMessage("Por favor escribe tu <strong>nombre completo</strong> para continuar:");
        return;
      }
      stepSession.name = clean;
      stepSession.step = "ASK_PHONE";
      setStepInputPlaceholder("ASK_PHONE");
      appendStepBotMessage(
        `¡Mucho gusto, <strong>${escapeHTML(stepSession.name)}</strong>! 😊<br><br>` +
          `<strong>Paso 2 de 5:</strong> Indícanos tu <strong>número de teléfono</strong> de contacto (ej. 8888-8888):`
      );
      return;
    }

    if (stepSession.step === "ASK_PHONE") {
      const digits = clean.replace(/\D/g, "");
      if (digits.length < 7) {
        appendStepBotMessage("Por favor ingresa un <strong>número de teléfono válido</strong> (ej. 8888-8888):");
        return;
      }
      stepSession.phone = clean;
      stepSession.step = "ASK_EMAIL";
      setStepInputPlaceholder("ASK_EMAIL");
      appendStepBotMessage(
        `Teléfono registrado (<strong>${escapeHTML(stepSession.phone)}</strong>). 📱<br><br>` +
          `<strong>Paso 3 de 5:</strong> Ahora escribe tu <strong>correo electrónico</strong> (ej. cliente@correo.com):`
      );
      return;
    }

    if (stepSession.step === "ASK_EMAIL") {
      if (!EMAIL_REGEX.test(clean)) {
        appendStepBotMessage("Por favor ingresa un <strong>correo electrónico válido</strong> (ej. cliente@correo.com):");
        return;
      }
      stepSession.email = clean;
      stepSession.step = "ASK_SERVICE";
      setStepInputPlaceholder("ASK_SERVICE");
      appendStepBotMessage(
        `¡Gracias, <strong>${escapeHTML(stepSession.name)}</strong>! Ya guardamos tus datos.<br><br>` +
          `<strong>Paso 4 de 5:</strong> Escribe el <strong>número (del 1 al 9)</strong> o haz clic en el servicio o producto que necesitas:`,
        renderNumberedMenuButtonsHTML()
      );
      return;
    }

    if (stepSession.step === "ASK_SERVICE") {
      const match = clean.match(/^[1-9]$/);
      const num = match ? match[0] : null;
      if (!num || !STEP_SERVICE_MENU[num]) {
        appendStepBotMessage(
          "Por favor responde con un <strong>número del 1 al 9</strong> o selecciona una opción de la lista:",
          renderNumberedMenuButtonsHTML()
        );
        return;
      }
      stepSession.serviceNumber = num;
      stepSession.serviceName = STEP_SERVICE_MENU[num];
      stepSession.step = "ASK_DETAILS";
      setStepInputPlaceholder("ASK_DETAILS");
      appendStepBotMessage(
        `Has seleccionado:<br>✅ <strong>${escapeHTML(stepSession.serviceName)}</strong><br><br>` +
          `<strong>Paso 5 de 5:</strong> Escribe la <strong>cantidad, formato (B/N o color, tamaño, diseño)</strong> y a qué hora deseas <strong>pasar a retirar sin filas</strong> en Asturias, San Juan:`
      );
      return;
    }

    if (stepSession.step === "ASK_DETAILS") {
      stepSession.details = clean;
      stepSession.step = "COMPLETED";
      await finalizeCompletedStepOrder({ ...stepSession });
    }
  }

  async function handleStepBotUserInput(text) {
    appendChatMessage("user", escapeHTML(text), false);
    await processLocalOrRemoteStep(text);
    if (chatbotInput) chatbotInput.focus();
  }

  if (startStepOrderBtn) {
    startStepOrderBtn.addEventListener("click", async () => {
      stepBotActive = true;
      stepSession = null;
      appendChatMessage("user", "Quiero hacer un pedido por encargo paso a paso", false);
      await processLocalOrRemoteStep("hola");
      if (chatbotInput) chatbotInput.focus();
    });
  }

  let lastChatSentAt = 0;

  if (chatbotForm && chatbotInput) {
    chatbotForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const hpChat = document.getElementById("chatbotHp");
      if (hpChat && hpChat.value.trim() !== "") return;

      const now = Date.now();
      if (now - lastChatSentAt < 600) return;

      const userQuestion = chatbotInput.value.trim();
      if (!userQuestion) return;
      lastChatSentAt = now;

      chatbotInput.value = "";
      const lower = userQuestion.toLowerCase();

      if (
        stepBotActive ||
        lower === "hola" ||
        lower === "holaaa" ||
        lower === "menu" ||
        lower === "menú" ||
        lower === "pedido"
      ) {
        stepBotActive = true;
        await handleStepBotUserInput(userQuestion);
        return;
      }

      appendChatMessage("user", escapeHTML(userQuestion), false);
      const answerHTML = matchFreeTextQuestion(userQuestion);
      setTimeout(() => {
        appendChatMessage("bot", answerHTML, true, userQuestion);
      }, 220);
    });
  }

  if (chatbotReset && chatbotMessages) {
    chatbotReset.addEventListener("click", () => {
      stepBotActive = false;
      stepSession = null;
      setStepInputPlaceholder("IDLE");
      chatbotMessages.innerHTML = `
        <div class="chat-msg bot">
          <div class="chat-bubble">
            ¡Holaaa! 👋 Bienvenido(a) a <strong>Bazar Copi Art</strong>. Gracias por escribirnos, estamos felices de ayudarte.<br><br>
            ¿Qué necesitas hoy?<br>
            • Consultar precios de copias, impresiones o folletos docentes.<br>
            • Encargar tarjetas, facturas, volantes o emplasticados.<br>
            • Ver regalos (tazas, peluches, bolsos, stickers y papelería).<br>
            • Preparar tu pedido en 5 pasos para retirar sin filas.<br><br>
            <em>¡Selecciona una opción a la izquierda o escribe tu consulta abajo!</em>
          </div>
        </div>
      `;
    });
  }

  /* 9. Control de Crisis y Respuesta Multicanal */
  const crisisTabs = document.querySelectorAll(".crisis-tab");
  const crisisWorkspace = document.getElementById("crisisWorkspace");

  const CRISIS_DATA = {
    viral: {
      badge: "Reputación Digital",
      strategy: "Disculpa breve, empatía sin confrontar y solución con plazo < 24 h",
      title: "Video viral contra la empresa",
      complaint:
        "\"Vi un video corto en redes donde un cliente comenta que su encargo de papelería personalizada tardó más de lo esperado. ¿Cómo garantizan la puntualidad en Bazar Copi Art?\"",
      botTrigger: "Vi un video viral con una queja sobre un pedido, ¿qué respaldo ofrecen?",
      channels: [
        {
          id: "whatsapp",
          name: "WhatsApp",
          tone: "Cercano, breve y resolutivo",
          body:
            "¡Hola! 👋 Lamentamos sinceramente el inconveniente mostrado en ese video. En Bazar Copi Art ya nos comunicamos directamente con la clienta para entregarle su pedido con prioridad hoy mismo y un detalle de cortesía.\n\n" +
            "En cada encargo confirmamos muestra previa y hora exacta de retiro en Asturias, San Juan. ¿En qué trabajo podemos ayudarte hoy?",
        },
        {
          id: "email",
          name: "Correo Electrónico",
          tone: "Formal, ≤120 palabras y con plazo",
          body:
            "Asunto: Compromiso de puntualidad y solución inmediata — Bazar Copi Art\n\n" +
            "Estimado(a) cliente:\n" +
            "Lamentamos sinceramente la demora puntual señalada recientemente en redes sociales. En Bazar Copi Art asumimos total responsabilidad por cumplir cada entrega acordada.\n\n" +
            "Hoy mismo contactamos a la clienta afectada para entregar su orden prioritaria en menos de 24 horas y reforzamos nuestro control de tiempos en estación de impresión. Quedamos a su disposición en el WhatsApp +506 6476-0290.\n\n" +
            "Atentamente,\nAdministración · Bazar Copi Art",
        },
        {
          id: "social",
          name: "Redes Sociales",
          tone: "Público, sereno y transparente",
          body:
            "En Bazar Copi Art escuchamos cada comentario con respeto y transparencia. 💛 Lamentamos la demora ocurrida en este pedido puntual; hoy mismo nos comunicamos con la clienta para resolverlo de inmediato en menos de 24 h y reforzamos nuestros controles de entrega. ¡Gracias por ayudarnos a mejorar! ✨",
        },
      ],
    },
    asistente: {
      badge: "Atención Automatizada",
      strategy: "Disculpa humana inmediata + escalado personal antes de las 4:30 p. m.",
      title: "Respuesta inapropiada del asistente",
      complaint:
        "\"Consulté en el bot por el precio especial de folletos para docentes y sentí que la respuesta automática fue confusa y no atendió mi caso.\"",
      botTrigger: "El asistente me dio una respuesta inapropiada y confusa sobre folletos.",
      channels: [
        {
          id: "whatsapp",
          name: "WhatsApp",
          tone: "Cálido, directo y humano",
          body:
            "¡Hola! 🙏 Soy parte del equipo humano de Bazar Copi Art. Te pedimos una disculpa sincera por la respuesta confusa de nuestro asistente automático.\n\n" +
            "Te atiendo personalmente desde este momento: contamos con tarifa especial para docentes en folletos desde ₡20 por página según volumen. Compárteme tu archivo y antes de las 4:30 p. m. te dejo la cotización exacta lista.",
        },
        {
          id: "email",
          name: "Correo Electrónico",
          tone: "Formal, correctivo y con plazo",
          body:
            "Asunto: Disculpa y atención personalizada a su consulta — Bazar Copi Art\n\n" +
            "Estimado(a) docente:\n" +
            "Ofrecemos una sincera disculpa por la respuesta imprecisa brindada por nuestro asistente virtual. Valoramos enormemente su tiempo y labor educativa.\n\n" +
            "Hoy mismo ajustamos el flujo automático y escalamos su caso a nuestra encargada. Antes de las 4:30 p. m. recibirá su cotización preferencial detallada por WhatsApp (+506 6476-0290) o por este medio.\n\n" +
            "Cordialmente,\nEquipo de Atención · Bazar Copi Art",
        },
        {
          id: "social",
          name: "Redes Sociales",
          tone: "Transparente y cercano",
          body:
            "¡Muchas gracias por avisarnos! 🙏 Lamentamos la respuesta imprecisa de nuestro asistente automático. Ya corregimos la configuración y nuestra encargada está atendiendo el caso personalmente en el WhatsApp +506 6476-0290. En Bazar Copi Art el trato humano y claro siempre va primero. ✨",
        },
      ],
    },
    datos: {
      badge: "Privacidad y Archivos",
      strategy: "Transparencia, confidencialidad de archivos y acción técnica verificable",
      title: "Filtración de base de datos",
      complaint:
        "\"Envié mis documentos para imprimir y dejé mi teléfono y correo. Me preocupa cómo protegen mis archivos y mis datos personales.\"",
      botTrigger: "Me preocupa una posible filtración de datos personales y mis archivos.",
      channels: [
        {
          id: "whatsapp",
          name: "WhatsApp",
          tone: "Sereno, claro y protector",
          body:
            "Hola, comprendemos tu preocupación y te damos total tranquilidad. 🔒 En Bazar Copi Art nunca almacenamos datos de tarjetas ni cuentas bancarias, y los documentos enviados se eliminan tras entregarte tu impresión.\n\n" +
            "Hoy mismo rotamos accesos y auditamos nuestros registros. Si deseas revisar o eliminar tu ficha de contacto, respóndenos aquí al +506 6476-0290 y lo ejecutamos en menos de 2 horas.",
        },
        {
          id: "email",
          name: "Correo Electrónico",
          tone: "Institucional, concreto y verificable",
          body:
            "Asunto: Aviso oficial de seguridad y protección de datos — Bazar Copi Art\n\n" +
            "Estimado(a) cliente:\n" +
            "En Bazar Copi Art la confidencialidad de sus datos y documentos es prioridad. Confirmamos que solo registramos contacto básico para entregas y jamás almacenamos información financiera.\n\n" +
            "Hoy reforzamos nuestras credenciales cifradas y controles de acceso al servidor. Si desea consultar, actualizar o eliminar su registro, responda este correo y lo procesaremos en menos de 24 horas.\n\n" +
            "Atentamente,\nDirección · Bazar Copi Art",
        },
        {
          id: "social",
          name: "Redes Sociales",
          tone: "Preventivo y tranquilizador",
          body:
            "Comunicado oficial 🔒: En Bazar Copi Art protegemos su privacidad con conexiones cifradas, acceso administrativo restringido y eliminación segura de archivos impresos. Nunca solicitamos claves ni tarjetas. Nuestro único canal oficial de WhatsApp es +506 6476-0290.",
        },
      ],
    },
    proveedor: {
      badge: "Cadena de Suministro",
      strategy: "Proveedor alterno activo y respaldo 100% del encargo o abono del 50%",
      title: "Proveedor clave dejó de operar",
      complaint:
        "\"Encargué tazas y papelería personalizada abonando el 50% y supe que un distribuidor de insumos cerró operaciones. ¿Qué pasará con mi pedido?\"",
      botTrigger: "Un proveedor dejó de operar, ¿qué pasa con mi encargo y abono del 50%?",
      channels: [
        {
          id: "whatsapp",
          name: "WhatsApp",
          tone: "Honesto y con opciones inmediatas",
          body:
            "¡Hola! ✨ Queremos hablarte con total transparencia: nuestro distribuidor habitual de tazas cerró esta semana, pero tu encargo y tu abono del 50% están 100% protegidos en Bazar Copi Art.\n\n" +
            "Ya activamos un proveedor alterno de igual calidad (con ajuste máximo de 24 h), o si prefieres te realizamos cambio inmediato o reembolso del 100% por SINPE Móvil hoy mismo. ¿Qué opción te queda mejor?",
        },
        {
          id: "email",
          name: "Correo Electrónico",
          tone: "Formal, transparente y con garantía",
          body:
            "Asunto: Respaldo garantizado de su pedido personalizado — Bazar Copi Art\n\n" +
            "Estimado(a) cliente:\n" +
            "Le informamos con transparencia sobre el cierre operativo de uno de nuestros proveedores externos de artículos personalizados. En Bazar Copi Art su anticipo del 50% cuenta con respaldo total.\n\n" +
            "Ya activamos un proveedor certificado para entregar su pedido con variación máxima de 24 horas, o puede solicitar reembolso íntegro vía SINPE Móvil en menos de 24 horas.\n\n" +
            "Atentamente,\nEquipo Bazar Copi Art",
        },
        {
          id: "social",
          name: "Redes Sociales",
          tone: "Transparente y de respaldo",
          body:
            "En Bazar Copi Art la honestidad va primero ✨. Ante el cierre de un distribuidor externo de insumos personalizados, ya activamos aliados alternos certificados. Todos los pedidos con reserva del 50% mantienen su calidad garantizada o reembolso total por SINPE en menos de 24 h. 💛",
        },
      ],
    },
  };

  function renderCrisisWorkspace(crisisKey) {
    if (!crisisWorkspace) return;
    const item = CRISIS_DATA[crisisKey];
    if (!item) return;

    const channelsHTML = item.channels
      .map(
        (ch) => `
        <article class="channel-card">
          <div>
            <div class="channel-header">
              <span class="channel-title">${escapeHTML(ch.name)}</span>
              <span class="channel-tone">${escapeHTML(ch.tone)}</span>
            </div>
            <p class="channel-body">${escapeHTML(ch.body)}</p>
          </div>
          <div class="channel-actions">
            <button type="button" class="btn-copy-channel" data-copy-text="${escapeHTML(ch.body)}">
              📋 Copiar respuesta
            </button>
            <span class="channel-copy-status" aria-live="polite"></span>
          </div>
        </article>
      `
      )
      .join("");

    crisisWorkspace.innerHTML = `
      <div class="crisis-complaint-card">
        <div class="crisis-complaint-info">
          <div class="crisis-meta">
            <span class="crisis-badge">${escapeHTML(item.badge)}</span>
            <span class="crisis-badge crisis-badge-strategy">${escapeHTML(item.strategy)}</span>
          </div>
          <h3>Escenario: ${escapeHTML(item.title)}</h3>
          <p class="crisis-quote">${escapeHTML(item.complaint)}</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm js-simulate-crisis-bot" data-trigger="${escapeHTML(item.botTrigger)}">
          Probar respuesta en el Asistente ↓
        </button>
      </div>
      <div class="crisis-channels-grid">
        ${channelsHTML}
      </div>
    `;

    crisisWorkspace.querySelectorAll(".btn-copy-channel").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const textToCopy = btn.getAttribute("data-copy-text") || "";
        const statusEl = btn.parentElement?.querySelector(".channel-copy-status");
        const copied = await copyTextToClipboard(textToCopy);
        if (statusEl) {
          statusEl.textContent = copied ? "✅ Copiado" : "No se pudo copiar";
          setTimeout(() => {
            statusEl.textContent = "";
          }, 2500);
        }
      });
    });

    const simBtn = crisisWorkspace.querySelector(".js-simulate-crisis-bot");
    if (simBtn) {
      simBtn.addEventListener("click", () => {
        const triggerText = simBtn.getAttribute("data-trigger");
        closeAdminModal();
        const chatSection = document.getElementById("preguntas");
        if (chatSection) {
          chatSection.scrollIntoView({ behavior: "smooth" });
        }
        if (triggerText) {
          stepBotActive = false;
          stepSession = null;
          appendChatMessage("user", escapeHTML(triggerText), false);
          const replyHTML = matchFreeTextQuestion(triggerText);
          setTimeout(() => {
            appendChatMessage("bot", replyHTML, true, triggerText);
          }, 260);
        }
      });
    }
  }

  if (crisisTabs.length && crisisWorkspace) {
    renderCrisisWorkspace("viral");

    crisisTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const key = tab.getAttribute("data-crisis");
        if (!key) return;
        crisisTabs.forEach((t) => {
          t.classList.remove("active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");
        renderCrisisWorkspace(key);
      });
    });
  }

  /* 10. Panel de Administración Completo (Ventas, Inventario, Clientes, Máquinas, Crisis, CX, Reportes) */
  const ADMIN_ORDERS_KEY = "bazar_copi_art_admin_orders_v2";
  const ADMIN_INV_KEY = "bazar_copi_art_admin_inventory_v2";
  const ADMIN_CLIENTS_KEY = "bazar_copi_art_admin_clients_v2";
  const ADMIN_MACHINES_KEY = "bazar_copi_art_admin_machines_v2";
  const ADMIN_CRISIS_KEY = "bazar_copi_art_admin_crisis_v2";
  const ADMIN_SAT_KEY = "bazar_copi_art_admin_sat_v2";
  const ADMIN_TOKEN_KEY = "bazar_copi_art_admin_token_v1";

  function getDefaultAdminClients() {
    return [
      {
        id: "CA001",
        name: "Prof. Laura Méndez",
        phone: "8844-2211",
        email: "laura.mendez@colegio.cr",
        channel: "WhatsApp",
        pay: "SINPE Móvil",
        prefs: "Folletos docentes y emplasticados",
        segment: "Frecuente",
        notes: "Docente de primaria, retira lunes 7:00 a.m.",
      },
      {
        id: "CA002",
        name: "Carlos Brenes",
        phone: "7012-4589",
        email: "carlos@emprende.cr",
        channel: "Tienda Física",
        pay: "SINPE Móvil",
        prefs: "Tarjetas de presentación y volantes",
        segment: "Frecuente",
        notes: "Emprendedor local en San Juan",
      },
      {
        id: "CA003",
        name: "Valeria Solano",
        phone: "8721-9034",
        email: "valeria.solano@correo.cr",
        channel: "WhatsApp",
        pay: "Efectivo",
        prefs: "Impresiones color, stickers y tazas",
        segment: "Nuevo",
        notes: "Estudiante universitaria",
      },
      {
        id: "CA004",
        name: "Sofía Jiménez",
        phone: "6099-8877",
        email: "sofia.jimenez@correo.cr",
        channel: "Redes Sociales",
        pay: "SINPE Móvil",
        prefs: "Tazas y regalos personalizados",
        segment: "En riesgo",
        notes: "Pendiente confirmar cambio de diseño de taza",
      },
    ];
  }

  function getDefaultAdminOrders() {
    return [
      {
        id: "PED001",
        date: "2026-12-14",
        name: "Prof. Laura Méndez",
        phone: "8844-2211",
        email: "laura.mendez@colegio.cr",
        category: "Folletos y Guías de Estudio",
        details: "250 páginas de antología docente B/N + 4 láminas emplasticadas",
        price: 7400,
        abono: 7400,
        pay: "SINPE Móvil",
        delivery: "Retiro en Tienda",
        source: "WhatsApp",
        status: "Entregado",
      },
      {
        id: "PED002",
        date: "2026-12-15",
        name: "Carlos Brenes",
        phone: "7012-4589",
        email: "carlos@emprende.cr",
        category: "Tarjetas de Presentación",
        details: "2 paquetes tarjetas ambos lados + 100 volantes papel bond (reserva 50%)",
        price: 10000,
        abono: 5000,
        pay: "SINPE Móvil",
        delivery: "Retiro sin filas",
        source: "Asistente 5 Pasos",
        status: "Apartado 50%",
      },
      {
        id: "PED003",
        date: "2026-12-16",
        name: "Valeria Solano",
        phone: "8721-9034",
        email: "valeria.solano@correo.cr",
        category: "Artículos de Papelería y Stickers",
        details: "50 stickers personalizados + 2 tazas de regalo",
        price: 5900,
        abono: 5900,
        pay: "Efectivo",
        delivery: "Listo en mostrador",
        source: "Tienda Física",
        status: "Listo para Retiro",
      },
      {
        id: "PED004",
        date: "2026-12-16",
        name: "Andrés Rojas",
        phone: "8933-1102",
        email: "andres.rojas@correo.cr",
        category: "Impresiones de Documentos",
        details: "30 impresiones a color + 2 copias de cédula a color",
        price: 3360,
        abono: 0,
        pay: "SINPE Móvil",
        delivery: "Retiro hoy 3:30 p.m.",
        source: "Formulario Web",
        status: "Pendiente",
      },
    ];
  }

  function getDefaultAdminInventory() {
    return [
      { id: "INV-001", sku: "COP-BN", name: "Fotocopias Blanco y Negro", category: "Copiado", stock: 3200, minStock: 500, unit: "hojas", costPrice: 8, salePrice: 20 },
      { id: "INV-002", sku: "COP-COL", name: "Fotocopias a Color", category: "Copiado", stock: 1100, minStock: 200, unit: "hojas", costPrice: 28, salePrice: 75 },
      { id: "INV-003", sku: "CED-BN", name: "Copia de Cédula (B/N)", category: "Copiado", stock: 600, minStock: 100, unit: "hojas", costPrice: 15, salePrice: 60 },
      { id: "INV-004", sku: "IMP-BN", name: "Impresiones Blanco y Negro", category: "Impresión", stock: 2600, minStock: 300, unit: "hojas", costPrice: 12, salePrice: 50 },
      { id: "INV-005", sku: "IMP-COL", name: "Impresiones a Color", category: "Impresión", stock: 1450, minStock: 250, unit: "hojas", costPrice: 35, salePrice: 100 },
      { id: "INV-006", sku: "EMP-TER", name: "Láminas de Emplasticado Térmico", category: "Negocios", stock: 115, minStock: 25, unit: "láminas", costPrice: 180, salePrice: 600 },
      { id: "INV-007", sku: "TAR-2L", name: "Tarjetas de Presentación (Paquete)", category: "Negocios", stock: 180, minStock: 40, unit: "paquetes", costPrice: 750, salePrice: 2500 },
      { id: "INV-008", sku: "VOL-100", name: "Volantes Papel Bond (100 uds)", category: "Negocios", stock: 75, minStock: 15, unit: "paquetes", costPrice: 1800, salePrice: 5000 },
      { id: "INV-009", sku: "PAP-STK", name: "Stickers Personalizados (50 uds)", category: "Papelería", stock: 58, minStock: 15, unit: "paquetes", costPrice: 900, salePrice: 2500 },
      { id: "INV-010", sku: "PAP-PER", name: "Kit Papelería Personalizada", category: "Papelería", stock: 12, minStock: 5, unit: "kits", costPrice: 3500, salePrice: 8000 },
      { id: "INV-011", sku: "REG-TAZ", name: "Tazas de Regalo", category: "Regalos", stock: 22, minStock: 6, unit: "uds", costPrice: 850, salePrice: 1700 },
      { id: "INV-012", sku: "REG-PEL", name: "Peluches de Regalo", category: "Regalos", stock: 4, minStock: 5, unit: "uds", costPrice: 1300, salePrice: 2500 },
      { id: "INV-013", sku: "REG-BOL", name: "Bolsos de Tela Reutilizables", category: "Regalos", stock: 18, minStock: 5, unit: "uds", costPrice: 1500, salePrice: 3000 },
      { id: "INV-014", sku: "REG-SEP", name: "Separadores de Libros", category: "Regalos", stock: 34, minStock: 8, unit: "uds", costPrice: 500, salePrice: 1500 },
      { id: "INV-015", sku: "INS-RES", name: "Resma Papel Bond Carta (500 hojas)", category: "Insumos", stock: 14, minStock: 4, unit: "resmas", costPrice: 2400, salePrice: 0 },
    ];
  }

  function getDefaultAdminMachines() {
    return [
      { id: "MAQ-001", name: "Fotocopiadora Principal B/N", model: "Multifuncional Láser B/N", meterCount: 12450, supplyLevel: "Tóner 85%", lastMaintenance: "2026-12-01", status: "Operativa" },
      { id: "MAQ-002", name: "Impresora Multifuncional Color", model: "Sistema Continuo CMYK", meterCount: 5320, supplyLevel: "Tintas CMYK 78%", lastMaintenance: "2026-12-05", status: "Operativa" },
      { id: "MAQ-003", name: "Emplasticadora Térmica", model: "Laminadora A3 / Carta / Carné", meterCount: 640, supplyLevel: "Rodillos limpios", lastMaintenance: "2026-11-28", status: "Operativa" },
      { id: "MAQ-004", name: "Guillotina / Cortadora Precisión", model: "Cizalla Industrial de Palanca", meterCount: 980, supplyLevel: "Cuchilla óptima", lastMaintenance: "2026-11-20", status: "Operativa" },
      { id: "MAQ-005", name: "Estación de Diseño y Caja", model: "PC Principal + Lector / CRM", meterCount: 1890, supplyLevel: "Sistema al día", lastMaintenance: "2026-12-10", status: "Operativa" },
    ];
  }

  function getDefaultAdminCrisis() {
    return [
      {
        id: "SEG001",
        date: "2026-12-15",
        client: "Carlos Brenes",
        channel: "WhatsApp",
        type: "Saldo pendiente / Encargo personalizado",
        summary: "Confirmar saldo restante (₡5.000) contra retiro de tarjetas y volantes.",
        status: "En revisión",
      },
      {
        id: "SEG002",
        date: "2026-12-10",
        client: "Camila Vargas (@camila.cr)",
        channel: "Redes Sociales",
        type: "Video viral contra la empresa",
        summary: "Demora puntual en papelería personalizada. Se entregó con prioridad en <24 h.",
        status: "Resuelto",
      },
      {
        id: "SEG003",
        date: "2026-12-12",
        client: "Luis Fernando Mora",
        channel: "WhatsApp",
        type: "Respuesta inapropiada del asistente",
        summary: "Duda en tarifa docente de folletos; atendido por encargada antes de las 4:30 p. m.",
        status: "Resuelto",
      },
      {
        id: "SEG004",
        date: "2026-12-13",
        client: "Andrea Solís",
        channel: "Correo Electrónico",
        type: "Filtración de base de datos",
        summary: "Consulta preventiva sobre eliminación de PDF impreso; confirmado borrado seguro.",
        status: "Resuelto",
      },
      {
        id: "SEG005",
        date: "2026-12-16",
        client: "Sofía Jiménez",
        channel: "WhatsApp",
        type: "Proveedor clave dejó de operar",
        summary: "Activado proveedor alterno para tazas personalizadas; ofrecido cambio o SINPE <24 h.",
        status: "Escalado",
      },
    ];
  }

  function getDefaultAdminSat() {
    return [
      {
        id: "SAT001",
        date: "2026-12-14",
        client: "Prof. Laura Méndez",
        rating: 5,
        comment: "Excelente nitidez en los folletos y estaban listos sin hacer fila a las 7:00 a.m.",
        rebuy: "Sí",
      },
      {
        id: "SAT002",
        date: "2026-12-15",
        client: "Carlos Brenes",
        rating: 5,
        comment: "Muy buena calidad en las tarjetas de presentación y atención rápida por WhatsApp.",
        rebuy: "Sí",
      },
      {
        id: "SAT003",
        date: "2026-12-16",
        client: "Valeria Solano",
        rating: 5,
        comment: "Los stickers quedaron hermosos y pagué súper rápido por SINPE Móvil.",
        rebuy: "Sí",
      },
    ];
  }

  function formatColones(amount) {
    const num = Number(amount) || 0;
    return "₡" + num.toLocaleString("es-CR");
  }

  function loadStorageArray(key, fallbackFn) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignorar
    }
    const seed = fallbackFn();
    try {
      localStorage.setItem(key, JSON.stringify(seed));
    } catch {
      // Ignorar
    }
    return seed;
  }

  function saveStorageArray(key, arr) {
    try {
      localStorage.setItem(key, JSON.stringify(arr));
    } catch {
      // Ignorar
    }
  }

  /**
   * Estima un precio base referencial si el pedido viene del formulario o chatbot sin monto explícito
   */
  function inferReferencePrice(category) {
    const c = String(category || "").toLowerCase();
    if (c.includes("fotocopias")) return 200;
    if (c.includes("cédula") || c.includes("cedula")) return 180;
    if (c.includes("impresiones")) return 500;
    if (c.includes("folletos")) return 2000;
    if (c.includes("emplasticado")) return 600;
    if (c.includes("tarjetas")) return 2500;
    if (c.includes("facturas") || c.includes("volantes")) return 5000;
    if (c.includes("stickers") || c.includes("papelería")) return 2500;
    if (c.includes("regalo")) return 1700;
    return 0;
  }

  function addAdminOrderRecord(record) {
    const orders = loadStorageArray(ADMIN_ORDERS_KEY, getDefaultAdminOrders);
    const today = new Date().toISOString().slice(0, 10);
    const nextNum = String(orders.length + 1).padStart(3, "0");
    const hasExplicitPrice = record.price !== undefined && record.price !== "";
    const price = hasExplicitPrice ? Number(record.price) || 0 : inferReferencePrice(record.category);
    const st = record.status || "Pendiente";
    const hasExplicitAbono = record.abono !== undefined && record.abono !== "";
    const abono = hasExplicitAbono
      ? Number(record.abono) || 0
      : st === "Pagado" || st === "Entregado"
        ? price
        : st === "Apartado 50%"
          ? Math.round(price * 0.5)
          : 0;

    orders.unshift({
      id: "PED" + nextNum,
      date: today,
      name: record.name || "Cliente",
      phone: record.phone || "-",
      email: record.email || "-",
      category: record.category || "-",
      details: record.details || "-",
      price,
      abono,
      pay: record.pay || "SINPE Móvil",
      delivery: record.delivery || "Retiro sin filas",
      source: record.source || "Web",
      status: st,
    });
    saveStorageArray(ADMIN_ORDERS_KEY, orders);

    // Si trae un teléfono real y aún no existe en Clientes CRM, lo registra sin duplicar
    const cleanDigits = String(record.phone || "").replace(/\D/g, "");
    if (cleanDigits.length >= 7) {
      const clients = loadStorageArray(ADMIN_CLIENTS_KEY, getDefaultAdminClients);
      const exists = clients.some((c) => c.phone.replace(/\D/g, "") === cleanDigits);
      if (!exists) {
        const nextClientCode = "CA" + String(clients.length + 1).padStart(3, "0");
        clients.unshift({
          id: nextClientCode,
          name: record.name || "Cliente",
          phone: record.phone,
          email: record.email || "-",
          channel: record.source === "Asistente 5 Pasos" ? "WhatsApp" : "Tienda / Web",
          pay: record.pay || "SINPE Móvil",
          prefs: record.category || "-",
          segment: "Nuevo",
          notes: "Agregado automáticamente desde pedido web",
        });
        saveStorageArray(ADMIN_CLIENTS_KEY, clients);
      }
    }

    if (adminDashboardView && !adminDashboardView.hidden) {
      renderAdminDashboard();
    }
  }

  const openAdminBtn = document.getElementById("openAdminBtn");
  const closeAdminBtn = document.getElementById("closeAdminBtn");
  const adminModalOverlay = document.getElementById("adminModalOverlay");
  const adminLoginView = document.getElementById("adminLoginView");
  const adminDashboardView = document.getElementById("adminDashboardView");
  const adminLoginForm = document.getElementById("adminLoginForm");
  const adminLoginError = document.getElementById("adminLoginError");
  const adminLogoutBtn = document.getElementById("adminLogoutBtn");
  const adminKpis = document.getElementById("adminKpis");
  const adminExecDashboard = document.getElementById("adminExecDashboard");
  const adminOrdersBody = document.getElementById("adminOrdersBody");
  const adminInvBody = document.getElementById("adminInvBody");
  const adminClientsBody = document.getElementById("adminClientsBody");
  const adminMachinesBody = document.getElementById("adminMachinesBody");
  const adminCrisisBody = document.getElementById("adminCrisisBody");
  const adminSatBody = document.getElementById("adminSatBody");
  const adminReportsGrid = document.getElementById("adminReportsGrid");
  const adminSearchInput = document.getElementById("adminSearchInput");
  const adminStatusFilter = document.getElementById("adminStatusFilter");
  const adminInvSearchInput = document.getElementById("adminInvSearchInput");
  const adminInvCatFilter = document.getElementById("adminInvCatFilter");
  const toggleNewOrderRowBtn = document.getElementById("toggleNewOrderRowBtn");
  const adminNewOrderForm = document.getElementById("adminNewOrderForm");
  const toggleNewInvRowBtn = document.getElementById("toggleNewInvRowBtn");
  const adminNewInvForm = document.getElementById("adminNewInvForm");
  const toggleNewClientRowBtn = document.getElementById("toggleNewClientRowBtn");
  const adminNewClientForm = document.getElementById("adminNewClientForm");
  const toggleNewMachineRowBtn = document.getElementById("toggleNewMachineRowBtn");
  const adminNewMachineForm = document.getElementById("adminNewMachineForm");
  const toggleNewCrisisRowBtn = document.getElementById("toggleNewCrisisRowBtn");
  const adminNewCrisisForm = document.getElementById("adminNewCrisisForm");
  const toggleNewSatRowBtn = document.getElementById("toggleNewSatRowBtn");
  const adminNewSatForm = document.getElementById("adminNewSatForm");
  const exportAdminCsvBtn = document.getElementById("exportAdminCsvBtn");

  let adminVerified = false;

  function getStoredAdminToken() {
    try {
      return localStorage.getItem(ADMIN_TOKEN_KEY) || "";
    } catch {
      return "";
    }
  }

  function setStoredAdminToken(token) {
    try {
      if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
      else localStorage.removeItem(ADMIN_TOKEN_KEY);
    } catch {
      // Ignorar
    }
  }

  // Verificar token guardado contra POST /api/admin-auth al recargar la página
  async function verifyStoredTokenOnBoot() {
    const token = getStoredAdminToken();
    if (!token || !window.location.protocol.startsWith("http")) return;
    try {
      const res = await fetch("/api/admin-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", token }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok) {
        adminVerified = true;
        if (adminModalOverlay && !adminModalOverlay.hidden) {
          syncAdminViews();
        }
      } else {
        adminVerified = false;
        setStoredAdminToken("");
      }
    } catch {
      // Ignorar si está offline
    }
  }
  verifyStoredTokenOnBoot();

  const WA_WELCOME_TEMPLATE =
    "¡Hola! 👋 Bienvenido(a) a *Bazar Copi Art* _(Papelería · Impresiones · Regalos)_.\n\n" +
    "🕒 *Horario:* Lun–Vie 6:30 a.m. – 4:30 p.m. | Sáb 9:00 a.m. – 1:00 p.m. | Dom: encargos por WhatsApp.\n" +
    "📍 *Ubicación:* Asturias, San Juan, San José.\n" +
    "💳 *Pagos:* SINPE Móvil y Efectivo.\n\n" +
    "📎 Envíanos tus archivos o haz tu pedido rápido aquí: https://bazar-copi-art.vercel.app/#preguntas";

  const WA_AWAY_TEMPLATE =
    "¡Hola! 👋 Gracias por escribir a *Bazar Copi Art*. En este momento estamos *fuera de horario laboral*.\n\n" +
    "📎 Tu mensaje o archivo ya quedó recibido. Apenas abramos (Lun–Vie 6:30 a.m. / Sáb 9:00 a.m.) te confirmaremos para que pases a retirar sin filas.\n" +
    "🤖 También puedes dejar tu pedido registrado en: https://bazar-copi-art.vercel.app/#preguntas";

  function renderAdminDashboard() {
    const orders = loadStorageArray(ADMIN_ORDERS_KEY, getDefaultAdminOrders);
    const inventory = loadStorageArray(ADMIN_INV_KEY, getDefaultAdminInventory);
    const clients = loadStorageArray(ADMIN_CLIENTS_KEY, getDefaultAdminClients);
    const machines = loadStorageArray(ADMIN_MACHINES_KEY, getDefaultAdminMachines);
    const crises = loadStorageArray(ADMIN_CRISIS_KEY, getDefaultAdminCrisis);
    const sats = loadStorageArray(ADMIN_SAT_KEY, getDefaultAdminSat);

    const activeOrders = orders.filter((o) => o.status !== "Cancelado");
    const totalSales = activeOrders.reduce((sum, o) => sum + (Number(o.price) || 0), 0);
    const totalCollected = activeOrders.reduce((sum, o) => sum + (Number(o.abono) || 0), 0);
    const pendingBalance = Math.max(0, totalSales - totalCollected);
    const entregados = orders.filter((o) => o.status === "Entregado").length;
    const lowStockCount = inventory.filter((i) => Number(i.stock) <= Number(i.minStock)).length;
    const opMachines = machines.filter((m) => m.status === "Operativa").length;
    const crisisPendientes = crises.filter((c) => c.status !== "Resuelto").length;
    const avgRating = sats.length
      ? (sats.reduce((acc, s) => acc + (Number(s.rating) || 0), 0) / sats.length).toFixed(1)
      : "—";

    if (adminKpis) {
      adminKpis.innerHTML = `
        <div class="admin-kpi-pill"><strong>${formatColones(totalSales)}</strong><span>Ventas Activas</span></div>
        <div class="admin-kpi-pill"><strong>${formatColones(pendingBalance)}</strong><span>Saldo por Cobrar</span></div>
        <div class="admin-kpi-pill"><strong>${orders.length}</strong><span>Pedidos</span></div>
        <div class="admin-kpi-pill"><strong>${lowStockCount}</strong><span>Alertas Stock</span></div>
        <div class="admin-kpi-pill"><strong>${opMachines}/${machines.length}</strong><span>Máquinas OK</span></div>
        <div class="admin-kpi-pill"><strong>${clients.length}</strong><span>Clientes CRM</span></div>
        <div class="admin-kpi-pill"><strong>${avgRating}/5</strong><span>Satisfacción CX</span></div>
      `;
    }

    /* Tab 0: Resumen Ejecutivo (Dashboard Principal) */
    if (adminExecDashboard) {
      const collectionPct = totalSales > 0 ? Math.min(100, Math.round((totalCollected / totalSales) * 100)) : 0;
      const sinpeSales = activeOrders
        .filter((o) => String(o.pay || "").toLowerCase().includes("sinpe"))
        .reduce((sum, o) => sum + (Number(o.price) || 0), 0);
      const cashSales = Math.max(0, totalSales - sinpeSales);
      const sinpePct = totalSales > 0 ? Math.round((sinpeSales / totalSales) * 100) : 0;
      const cashPct = totalSales > 0 ? Math.max(0, 100 - sinpePct) : 0;

      const inProgressOrders = activeOrders.filter(
        (o) => o.status === "Pendiente" || o.status === "En Proceso" || o.status === "Listo para Retiro" || o.status === "Apartado 50%"
      );
      const completedOrdersCount = activeOrders.filter(
        (o) => o.status === "Entregado" || o.status === "Pagado"
      ).length;
      const completionPct = activeOrders.length > 0 ? Math.round((completedOrdersCount / activeOrders.length) * 100) : 0;

      // Categoría con mayor facturación
      const catTotals = {};
      activeOrders.forEach((o) => {
        const key = o.category || "General";
        catTotals[key] = (catTotals[key] || 0) + (Number(o.price) || 0);
      });
      const topCatEntry = Object.entries(catTotals).sort((a, b) => b[1] - a[1])[0];
      const topCategoryLabel = topCatEntry
        ? `${topCatEntry[0]} (${formatColones(topCatEntry[1])})`
        : "Sin ventas registradas";

      // Alertas accionables inteligentes
      const lowStockItems = inventory.filter((i) => Number(i.stock) <= Number(i.minStock));
      const nonOpMachines = machines.filter((m) => m.status !== "Operativa");
      const alerts = [];

      if (inProgressOrders.length > 0) {
        alerts.push({
          tone: "is-warn",
          title: `${inProgressOrders.length} pedido(s) en curso o listos para retiro`,
          sub: `Incluye encargos pendientes de entrega o preparación en tienda.`,
          tab: "registros",
          cta: "Ver pedidos →",
        });
      }
      if (pendingBalance > 0) {
        alerts.push({
          tone: "is-warn",
          title: `${formatColones(pendingBalance)} pendientes por cobrar`,
          sub: `Saldos de apartados del 50% o pedidos por liquidar contra retiro.`,
          tab: "registros",
          cta: "Revisar cobros →",
        });
      }
      if (lowStockItems.length > 0) {
        const names = lowStockItems.slice(0, 2).map((i) => `${i.name} (${i.stock} ${i.unit})`).join(", ");
        alerts.push({
          tone: "is-warn",
          title: `${lowStockItems.length} alerta(s) de inventario bajo`,
          sub: names,
          tab: "inventario",
          cta: "Reponer stock →",
        });
      } else {
        alerts.push({
          tone: "is-ok",
          title: "Inventario al día",
          sub: `Todos los ${inventory.length} productos e insumos superan el mínimo.`,
          tab: "inventario",
          cta: "Ver inventario →",
        });
      }
      if (nonOpMachines.length > 0) {
        alerts.push({
          tone: "is-warn",
          title: `${nonOpMachines.length} equipo(s) requieren atención`,
          sub: nonOpMachines.map((m) => `${m.name}: ${m.status}`).join(" · "),
          tab: "maquinas",
          cta: "Ver máquinas →",
        });
      } else {
        alerts.push({
          tone: "is-ok",
          title: `${opMachines}/${machines.length} máquinas operativas`,
          sub: "Fotocopiadora, impresora color, emplasticadora y guillotina listas.",
          tab: "maquinas",
          cta: "Ver equipos →",
        });
      }
      if (crisisPendientes > 0) {
        alerts.push({
          tone: "is-warn",
          title: `${crisisPendientes} caso(s) de seguimiento abiertos`,
          sub: "Revisa respuestas multicanal o recordatorios pendientes.",
          tab: "quejas",
          cta: "Control de crisis →",
        });
      }

      const recentOrders = orders.slice(0, 4);
      const recentRowsHTML = recentOrders.length
        ? recentOrders
            .map((o) => {
              const price = Number(o.price) || 0;
              const saldo = Math.max(0, price - (Number(o.abono) || 0));
              const waMsg = `Hola ${o.name} ✨, te saludamos de Bazar Copi Art sobre tu pedido ${o.id} (${o.category}). Estado actual: ${o.status}.`;
              return `
                <tr>
                  <td><strong>${escapeHTML(o.id)}</strong><br><small>${escapeHTML(o.date)}</small></td>
                  <td><strong>${escapeHTML(o.name)}</strong><br><small>${escapeHTML(o.phone)}</small></td>
                  <td>${escapeHTML(o.category)}<br><small>${escapeHTML(o.details)}</small></td>
                  <td><strong>${price ? formatColones(price) : "Por cotizar"}</strong>${saldo > 0 ? `<br><small>Saldo: ${formatColones(saldo)}</small>` : ""}</td>
                  <td><span class="stock-badge ${o.status === "Entregado" || o.status === "Pagado" ? "ok" : "low"}">${escapeHTML(o.status)}</span></td>
                  <td>
                    <a href="${buildWhatsAppUrl(waMsg, o.phone)}" target="_blank" rel="noopener noreferrer" class="admin-mini-btn">WhatsApp</a>
                  </td>
                </tr>
              `;
            })
            .join("")
        : `<tr><td colspan="6">Aún no hay pedidos registrados.</td></tr>`;

      adminExecDashboard.innerHTML = `
        <div class="exec-quick-bar">
          <div class="exec-quick-title">
            <strong>Panorama General del Negocio · Bazar Copi Art</strong>
            <span>Categoría líder actual: ${escapeHTML(topCategoryLabel)}</span>
          </div>
          <div class="exec-quick-actions">
            <button type="button" class="btn btn-primary btn-sm js-exec-action" data-jump="registros" data-open-form="adminNewOrderForm">+ Registrar venta</button>
            <button type="button" class="btn btn-outline btn-sm js-exec-action" data-jump="inventario" data-open-form="adminNewInvForm">+ Agregar producto</button>
            <button type="button" class="btn btn-outline btn-sm js-exec-action" data-jump="clientes" data-open-form="adminNewClientForm">+ Nuevo cliente</button>
          </div>
        </div>

        <div class="exec-summary-grid">
          <div class="exec-stat-card is-green">
            <span class="exec-stat-label">Ventas Activas</span>
            <strong class="exec-stat-value">${formatColones(totalSales)}</strong>
            <span class="exec-stat-sub">Cobrado: ${formatColones(totalCollected)} (${collectionPct}%)</span>
          </div>
          <div class="exec-stat-card is-gold">
            <span class="exec-stat-label">Saldo por Cobrar</span>
            <strong class="exec-stat-value">${formatColones(pendingBalance)}</strong>
            <span class="exec-stat-sub">${activeOrders.filter((o) => (Number(o.price) || 0) > (Number(o.abono) || 0)).length} pedido(s) con saldo pendiente</span>
          </div>
          <div class="exec-stat-card">
            <span class="exec-stat-label">Flujo de Pedidos</span>
            <strong class="exec-stat-value">${inProgressOrders.length} en curso</strong>
            <span class="exec-stat-sub">${entregados} entregado(s) de ${orders.length} totales</span>
          </div>
          <div class="exec-stat-card is-green">
            <span class="exec-stat-label">Clientes y Calidad</span>
            <strong class="exec-stat-value">★ ${avgRating}/5</strong>
            <span class="exec-stat-sub">${clients.length} clientes CRM · ${opMachines}/${machines.length} máquinas OK</span>
          </div>
        </div>

        <div class="exec-split-grid">
          <div class="exec-panel-box">
            <div class="exec-panel-head">
              <h3>Indicadores de Cobro y Canales de Pago</h3>
              <button type="button" class="admin-mini-btn js-exec-action" data-jump="reportes">Ver reporte completo →</button>
            </div>
            <div class="exec-bar-list">
              <div>
                <div class="exec-bar-top">
                  <span>Efectividad de cobro (${formatColones(totalCollected)} de ${formatColones(totalSales)})</span>
                  <strong>${collectionPct}%</strong>
                </div>
                <div class="exec-bar-track"><div class="exec-bar-fill is-green" style="width: ${collectionPct}%"></div></div>
              </div>
              <div>
                <div class="exec-bar-top">
                  <span>Ventas por SINPE Móvil (${formatColones(sinpeSales)})</span>
                  <strong>${sinpePct}%</strong>
                </div>
                <div class="exec-bar-track"><div class="exec-bar-fill" style="width: ${sinpePct}%"></div></div>
              </div>
              <div>
                <div class="exec-bar-top">
                  <span>Ventas en Efectivo (${formatColones(cashSales)})</span>
                  <strong>${cashPct}%</strong>
                </div>
                <div class="exec-bar-track"><div class="exec-bar-fill" style="width: ${cashPct}%"></div></div>
              </div>
              <div>
                <div class="exec-bar-top">
                  <span>Pedidos pagados o entregados (${completedOrdersCount}/${activeOrders.length})</span>
                  <strong>${completionPct}%</strong>
                </div>
                <div class="exec-bar-track"><div class="exec-bar-fill is-green" style="width: ${completionPct}%"></div></div>
              </div>
            </div>
          </div>

          <div class="exec-panel-box">
            <div class="exec-panel-head">
              <h3>Atención Prioritaria de Hoy</h3>
            </div>
            <div class="exec-alert-list">
              ${alerts
                .map(
                  (a) => `
                <div class="exec-alert-item ${a.tone}">
                  <div class="exec-alert-text">
                    <strong>${escapeHTML(a.title)}</strong>
                    <span>${escapeHTML(a.sub)}</span>
                  </div>
                  <button type="button" class="admin-mini-btn js-exec-action" data-jump="${escapeHTML(a.tab)}">${escapeHTML(a.cta)}</button>
                </div>
              `
                )
                .join("")}
            </div>
          </div>
        </div>

        <div class="exec-panel-box">
          <div class="exec-panel-head">
            <h3>Últimos Pedidos Recientes</h3>
            <button type="button" class="admin-mini-btn js-exec-action" data-jump="registros">Gestionar todos (${orders.length}) →</button>
          </div>
          <div class="admin-table-wrap">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>Código / Fecha</th>
                  <th>Cliente</th>
                  <th>Servicio / Detalle</th>
                  <th>Monto</th>
                  <th>Estado</th>
                  <th>Contacto</th>
                </tr>
              </thead>
              <tbody>${recentRowsHTML}</tbody>
            </table>
          </div>
        </div>
      `;

      adminExecDashboard.querySelectorAll(".js-exec-action").forEach((btn) => {
        btn.addEventListener("click", () => {
          const jump = btn.getAttribute("data-jump");
          const formId = btn.getAttribute("data-open-form");
          if (jump) switchAdminTab(jump);
          if (formId) {
            const formEl = document.getElementById(formId);
            if (formEl) {
              formEl.hidden = false;
              formEl.querySelector("input")?.focus();
            }
          }
        });
      });
    }

    /* Tab 1: Ventas y Pedidos */
    if (adminOrdersBody) {
      const q = (adminSearchInput?.value || "").trim().toLowerCase();
      const statusFilter = adminStatusFilter?.value || "all";

      const filtered = orders.filter((o) => {
        const matchesStatus = statusFilter === "all" || o.status === statusFilter;
        const matchesQuery =
          !q ||
          o.id.toLowerCase().includes(q) ||
          o.name.toLowerCase().includes(q) ||
          o.phone.toLowerCase().includes(q) ||
          o.category.toLowerCase().includes(q) ||
          o.details.toLowerCase().includes(q) ||
          o.status.toLowerCase().includes(q);
        return matchesStatus && matchesQuery;
      });

      const statuses = [
        "Pendiente",
        "En Proceso",
        "Listo para Retiro",
        "Apartado 50%",
        "Pagado",
        "Entregado",
        "Cancelado",
      ];

      adminOrdersBody.innerHTML = filtered.length
        ? filtered
            .map((o) => {
              const optionsHTML = statuses
                .map(
                  (st) =>
                    `<option value="${escapeHTML(st)}" ${o.status === st ? "selected" : ""}>${escapeHTML(st)}</option>`
                )
                .join("");
              const price = Number(o.price) || 0;
              const abono = Number(o.abono) || 0;
              const saldo = Math.max(0, price - abono);
              const montoHTML = price
                ? `<strong>${formatColones(price)}</strong><br><small>Abono: ${formatColones(abono)} · Saldo: ${formatColones(saldo)}</small>`
                : `<small>Por cotizar</small>`;
              const waMsg = `Hola ${o.name} ✨, te saludamos de Bazar Copi Art sobre tu pedido ${o.id} (${o.category}). Estado actual: ${o.status}.`;
              return `
                <tr>
                  <td><strong>${escapeHTML(o.id)}</strong><br><small>${escapeHTML(o.date)}</small></td>
                  <td><strong>${escapeHTML(o.name)}</strong><br><small>${escapeHTML(o.phone)}</small></td>
                  <td><strong>${escapeHTML(o.category)}</strong><br><small>${escapeHTML(o.details)}</small></td>
                  <td>${montoHTML}</td>
                  <td>${escapeHTML(o.pay || "SINPE Móvil")}<br><small>${escapeHTML(o.delivery || "Retiro en Tienda")}</small></td>
                  <td>${escapeHTML(o.source)}</td>
                  <td>
                    <select class="admin-status-select js-order-status" data-id="${escapeHTML(o.id)}">
                      ${optionsHTML}
                    </select>
                  </td>
                  <td>
                    <div class="admin-row-actions">
                      <a href="${buildWhatsAppUrl(waMsg, o.phone)}" target="_blank" rel="noopener noreferrer" class="admin-mini-btn">WhatsApp</a>
                      <button type="button" class="admin-mini-btn admin-mini-btn-danger js-delete-order" data-id="${escapeHTML(o.id)}">Eliminar</button>
                    </div>
                  </td>
                </tr>
              `;
            })
            .join("")
        : `<tr><td colspan="8">No hay ventas o pedidos que coincidan con el filtro.</td></tr>`;

      adminOrdersBody.querySelectorAll(".js-order-status").forEach((sel) => {
        sel.addEventListener("change", () => {
          const id = sel.getAttribute("data-id");
          const current = loadStorageArray(ADMIN_ORDERS_KEY, getDefaultAdminOrders);
          const idx = current.findIndex((x) => x.id === id);
          if (idx >= 0) {
            current[idx].status = sel.value;
            if (sel.value === "Pagado" || sel.value === "Entregado") {
              current[idx].abono = Number(current[idx].price) || current[idx].abono;
            } else if (sel.value === "Apartado 50%" && !current[idx].abono && current[idx].price) {
              current[idx].abono = Math.round(Number(current[idx].price) * 0.5);
            }
            saveStorageArray(ADMIN_ORDERS_KEY, current);
            renderAdminDashboard();
          }
        });
      });

      adminOrdersBody.querySelectorAll(".js-delete-order").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          if (!window.confirm(`¿Deseas eliminar el pedido ${id}?`)) return;
          const current = loadStorageArray(ADMIN_ORDERS_KEY, getDefaultAdminOrders).filter(
            (x) => x.id !== id
          );
          saveStorageArray(ADMIN_ORDERS_KEY, current);
          renderAdminDashboard();
        });
      });
    }

    /* Tab 2: Inventario */
    if (adminInvBody) {
      const iq = (adminInvSearchInput?.value || "").trim().toLowerCase();
      const icat = adminInvCatFilter?.value || "all";

      const filteredInv = inventory.filter((item) => {
        const matchCat = icat === "all" || item.category === icat;
        const matchQ =
          !iq ||
          item.name.toLowerCase().includes(iq) ||
          item.sku.toLowerCase().includes(iq) ||
          item.category.toLowerCase().includes(iq);
        return matchCat && matchQ;
      });

      adminInvBody.innerHTML = filteredInv.length
        ? filteredInv
            .map((item) => {
              const st = Number(item.stock) || 0;
              const min = Number(item.minStock) || 0;
              const badgeClass = st <= 0 ? "out" : st <= min ? "low" : "ok";
              const badgeLabel = st <= 0 ? "Agotado" : st <= min ? "Stock Bajo" : "Disponible";
              return `
                <tr>
                  <td><strong>${escapeHTML(item.id)}</strong><br><small>${escapeHTML(item.sku)}</small></td>
                  <td><strong>${escapeHTML(item.name)}</strong></td>
                  <td>${escapeHTML(item.category)}</td>
                  <td>
                    <div class="stock-stepper">
                      <button type="button" class="stock-stepper-btn js-inv-step" data-id="${escapeHTML(item.id)}" data-delta="-1" aria-label="Restar existencia">-</button>
                      <strong>${st}</strong> <small>${escapeHTML(item.unit)}</small>
                      <button type="button" class="stock-stepper-btn js-inv-step" data-id="${escapeHTML(item.id)}" data-delta="1" aria-label="Sumar existencia">+</button>
                    </div>
                    <small>Mín: ${min}</small>
                  </td>
                  <td><span class="stock-badge ${badgeClass}">${badgeLabel}</span></td>
                  <td>Costo: ${formatColones(item.costPrice)}<br><strong>Venta: ${item.salePrice ? formatColones(item.salePrice) : "Insumo interno"}</strong></td>
                  <td>
                    <button type="button" class="admin-mini-btn admin-mini-btn-danger js-delete-inv" data-id="${escapeHTML(item.id)}">Eliminar</button>
                  </td>
                </tr>
              `;
            })
            .join("")
        : `<tr><td colspan="7">No hay productos en inventario para este filtro.</td></tr>`;

      adminInvBody.querySelectorAll(".js-inv-step").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          const delta = Number(btn.getAttribute("data-delta")) || 0;
          const current = loadStorageArray(ADMIN_INV_KEY, getDefaultAdminInventory);
          const idx = current.findIndex((x) => x.id === id);
          if (idx >= 0) {
            current[idx].stock = Math.max(0, (Number(current[idx].stock) || 0) + delta);
            saveStorageArray(ADMIN_INV_KEY, current);
            renderAdminDashboard();
          }
        });
      });

      adminInvBody.querySelectorAll(".js-delete-inv").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          if (!window.confirm(`¿Eliminar el ítem ${id} del inventario?`)) return;
          const current = loadStorageArray(ADMIN_INV_KEY, getDefaultAdminInventory).filter(
            (x) => x.id !== id
          );
          saveStorageArray(ADMIN_INV_KEY, current);
          renderAdminDashboard();
        });
      });
    }

    /* Tab 3: Clientes (CRM) */
    if (adminClientsBody) {
      const segments = ["Nuevo", "Frecuente", "En riesgo"];
      adminClientsBody.innerHTML = clients.length
        ? clients
            .map((c) => {
              const segOpts = segments
                .map(
                  (sg) =>
                    `<option value="${escapeHTML(sg)}" ${c.segment === sg ? "selected" : ""}>${escapeHTML(sg)}</option>`
                )
                .join("");
              const waClientMsg = `Hola ${c.name} 👋, te saludamos de Bazar Copi Art en Asturias, San Juan.`;
              return `
                <tr>
                  <td><strong>${escapeHTML(c.id)}</strong></td>
                  <td><strong>${escapeHTML(c.name)}</strong><br><small>${escapeHTML(c.notes || "")}</small></td>
                  <td>${escapeHTML(c.phone)}<br><small>${escapeHTML(c.email || "-")}</small></td>
                  <td>${escapeHTML(c.channel)} · ${escapeHTML(c.pay)}</td>
                  <td>${escapeHTML(c.prefs || "-")}</td>
                  <td>
                    <select class="admin-status-select js-client-segment" data-id="${escapeHTML(c.id)}">
                      ${segOpts}
                    </select>
                  </td>
                  <td>
                    <div class="admin-row-actions">
                      <a href="${buildWhatsAppUrl(waClientMsg, c.phone)}" target="_blank" rel="noopener noreferrer" class="admin-mini-btn">WhatsApp</a>
                      <button type="button" class="admin-mini-btn admin-mini-btn-danger js-delete-client" data-id="${escapeHTML(c.id)}">Eliminar</button>
                    </div>
                  </td>
                </tr>
              `;
            })
            .join("")
        : `<tr><td colspan="7">No hay clientes registrados.</td></tr>`;

      adminClientsBody.querySelectorAll(".js-client-segment").forEach((sel) => {
        sel.addEventListener("change", () => {
          const id = sel.getAttribute("data-id");
          const current = loadStorageArray(ADMIN_CLIENTS_KEY, getDefaultAdminClients);
          const idx = current.findIndex((x) => x.id === id);
          if (idx >= 0) {
            current[idx].segment = sel.value;
            saveStorageArray(ADMIN_CLIENTS_KEY, current);
            renderAdminDashboard();
          }
        });
      });

      adminClientsBody.querySelectorAll(".js-delete-client").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          if (!window.confirm(`¿Seguro que deseas eliminar la ficha del cliente ${id}?`)) return;
          const current = loadStorageArray(ADMIN_CLIENTS_KEY, getDefaultAdminClients).filter(
            (x) => x.id !== id
          );
          saveStorageArray(ADMIN_CLIENTS_KEY, current);
          renderAdminDashboard();
        });
      });
    }

    /* Tab 4: Máquinas y Equipos */
    if (adminMachinesBody) {
      const mStatuses = ["Operativa", "Requiere Insumo", "En Mantenimiento"];
      adminMachinesBody.innerHTML = machines.length
        ? machines
            .map((m) => {
              const stOpts = mStatuses
                .map(
                  (st) =>
                    `<option value="${escapeHTML(st)}" ${m.status === st ? "selected" : ""}>${escapeHTML(st)}</option>`
                )
                .join("");
              return `
                <tr>
                  <td><strong>${escapeHTML(m.id)}</strong></td>
                  <td><strong>${escapeHTML(m.name)}</strong><br><small>${escapeHTML(m.model)}</small></td>
                  <td><strong>${(Number(m.meterCount) || 0).toLocaleString("es-CR")}</strong> <small>usos</small></td>
                  <td>${escapeHTML(m.supplyLevel)}</td>
                  <td>${escapeHTML(m.lastMaintenance || "-")}</td>
                  <td>
                    <select class="admin-status-select js-machine-status" data-id="${escapeHTML(m.id)}">
                      ${stOpts}
                    </select>
                  </td>
                  <td>
                    <div class="admin-row-actions">
                      <button type="button" class="admin-mini-btn js-machine-add100" data-id="${escapeHTML(m.id)}">+100 pág</button>
                      <button type="button" class="admin-mini-btn admin-mini-btn-danger js-delete-machine" data-id="${escapeHTML(m.id)}">Eliminar</button>
                    </div>
                  </td>
                </tr>
              `;
            })
            .join("")
        : `<tr><td colspan="7">No hay máquinas registradas.</td></tr>`;

      adminMachinesBody.querySelectorAll(".js-machine-status").forEach((sel) => {
        sel.addEventListener("change", () => {
          const id = sel.getAttribute("data-id");
          const current = loadStorageArray(ADMIN_MACHINES_KEY, getDefaultAdminMachines);
          const idx = current.findIndex((x) => x.id === id);
          if (idx >= 0) {
            current[idx].status = sel.value;
            saveStorageArray(ADMIN_MACHINES_KEY, current);
            renderAdminDashboard();
          }
        });
      });

      adminMachinesBody.querySelectorAll(".js-machine-add100").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          const current = loadStorageArray(ADMIN_MACHINES_KEY, getDefaultAdminMachines);
          const idx = current.findIndex((x) => x.id === id);
          if (idx >= 0) {
            current[idx].meterCount = (Number(current[idx].meterCount) || 0) + 100;
            saveStorageArray(ADMIN_MACHINES_KEY, current);
            renderAdminDashboard();
          }
        });
      });

      adminMachinesBody.querySelectorAll(".js-delete-machine").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          if (!window.confirm(`¿Eliminar equipo ${id}?`)) return;
          const current = loadStorageArray(ADMIN_MACHINES_KEY, getDefaultAdminMachines).filter(
            (x) => x.id !== id
          );
          saveStorageArray(ADMIN_MACHINES_KEY, current);
          renderAdminDashboard();
        });
      });
    }

    /* Tab 5: Seguimiento y Crisis */
    if (adminCrisisBody) {
      const crisisStatuses = ["En revisión", "Escalado", "Resuelto"];
      adminCrisisBody.innerHTML = crises.length
        ? crises
            .map((c) => {
              const optionsHTML = crisisStatuses
                .map(
                  (st) =>
                    `<option value="${escapeHTML(st)}" ${c.status === st ? "selected" : ""}>${escapeHTML(st)}</option>`
                )
                .join("");
              return `
                <tr>
                  <td><strong>${escapeHTML(c.id)}</strong><br><small>${escapeHTML(c.date)}</small></td>
                  <td><strong>${escapeHTML(c.client)}</strong><br><small>${escapeHTML(c.channel)}</small></td>
                  <td>${escapeHTML(c.type)}</td>
                  <td>${escapeHTML(c.summary)}</td>
                  <td>
                    <select class="admin-status-select js-crisis-status" data-id="${escapeHTML(c.id)}">
                      ${optionsHTML}
                    </select>
                  </td>
                  <td>
                    <button type="button" class="admin-mini-btn admin-mini-btn-danger js-delete-crisis" data-id="${escapeHTML(c.id)}">Eliminar</button>
                  </td>
                </tr>
              `;
            })
            .join("")
        : `<tr><td colspan="6">No hay casos registrados.</td></tr>`;

      adminCrisisBody.querySelectorAll(".js-crisis-status").forEach((sel) => {
        sel.addEventListener("change", () => {
          const id = sel.getAttribute("data-id");
          const current = loadStorageArray(ADMIN_CRISIS_KEY, getDefaultAdminCrisis);
          const idx = current.findIndex((x) => x.id === id);
          if (idx >= 0) {
            current[idx].status = sel.value;
            saveStorageArray(ADMIN_CRISIS_KEY, current);
            renderAdminDashboard();
          }
        });
      });

      adminCrisisBody.querySelectorAll(".js-delete-crisis").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          if (!window.confirm(`¿Eliminar el caso ${id}?`)) return;
          const current = loadStorageArray(ADMIN_CRISIS_KEY, getDefaultAdminCrisis).filter(
            (x) => x.id !== id
          );
          saveStorageArray(ADMIN_CRISIS_KEY, current);
          renderAdminDashboard();
        });
      });
    }

    /* Tab 6: Satisfacción (CX) */
    if (adminSatBody) {
      adminSatBody.innerHTML = sats.length
        ? sats
            .map(
              (s) => `
              <tr>
                <td><strong>${escapeHTML(s.id)}</strong><br><small>${escapeHTML(s.date)}</small></td>
                <td><strong>${escapeHTML(s.client)}</strong></td>
                <td>${"★".repeat(Number(s.rating) || 0)} (${escapeHTML(s.rating)}/5)</td>
                <td>${escapeHTML(s.comment)}</td>
                <td>${escapeHTML(s.rebuy)}</td>
                <td>
                  <button type="button" class="admin-mini-btn admin-mini-btn-danger js-delete-sat" data-id="${escapeHTML(s.id)}">Eliminar</button>
                </td>
              </tr>
            `
            )
            .join("")
        : `<tr><td colspan="6">No hay encuestas registradas.</td></tr>`;

      adminSatBody.querySelectorAll(".js-delete-sat").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          if (!window.confirm(`¿Eliminar la opinión ${id}?`)) return;
          const current = loadStorageArray(ADMIN_SAT_KEY, getDefaultAdminSat).filter(
            (x) => x.id !== id
          );
          saveStorageArray(ADMIN_SAT_KEY, current);
          renderAdminDashboard();
        });
      });
    }

    /* Tab 7: Reportes, Plantillas WhatsApp y Seguridad */
    if (adminReportsGrid) {
      const nuevos = clients.filter((c) => c.segment === "Nuevo").length;
      const frecuentes = clients.filter((c) => c.segment === "Frecuente").length;
      const enRiesgo = clients.filter((c) => c.segment === "En riesgo").length;
      const rebuyCount = sats.filter((s) => s.rebuy === "Sí").length;

      adminReportsGrid.innerHTML = `
        <div class="admin-report-card">
          <h3>Resumen Operativo y Ventas en Vivo</h3>
          <ul class="admin-report-list">
            <li><span>Ventas totales activas</span><strong>${formatColones(totalSales)}</strong></li>
            <li><span>Monto cobrado (SINPE / Efectivo)</span><strong>${formatColones(totalCollected)}</strong></li>
            <li><span>Saldo pendiente por cobrar</span><strong>${formatColones(pendingBalance)}</strong></li>
            <li><span>Pedidos entregados / totales</span><strong>${entregados} de ${orders.length}</strong></li>
            <li><span>Clientes CRM</span><strong>${clients.length} (Nuevos: ${nuevos} · Frecuentes: ${frecuentes} · En riesgo: ${enRiesgo})</strong></li>
            <li><span>Ítems con alerta de stock bajo</span><strong>${lowStockCount} de ${inventory.length}</strong></li>
            <li><span>Máquinas operativas</span><strong>${opMachines} de ${machines.length}</strong></li>
            <li><span>Calificación CX / Recompra</span><strong>${avgRating}/5 (${rebuyCount}/${sats.length} volverían)</strong></li>
          </ul>
        </div>
        <div class="admin-report-card">
          <h3>Seguridad del Servidor y Protección de Datos</h3>
          <ul class="admin-security-list">
            <li>🔒 <strong>Autenticación Serverless (HMAC-SHA256):</strong> Validada en <code>/api/admin-auth</code> con comparación <code>timingSafeEqual</code> y bloqueo de 30s tras 5 intentos por IP.</li>
            <li>🛡️ <strong>Confidencialidad de archivos:</strong> Los documentos enviados por WhatsApp se usan únicamente para impresión y nunca almacenamos datos bancarios.</li>
            <li>🚫 <strong>Control anti-duplicados:</strong> Verificación automática por teléfono al crear clientes o recibir pedidos de 5 pasos.</li>
            <li>📊 <strong>Respaldo compatible con Excel:</strong> Usa el botón superior <em>Exportar CSV</em> para descargar todas las ventas con codificación UTF-8.</li>
          </ul>
        </div>
        <div class="admin-report-card admin-report-card-wide">
          <h3>Plantillas Oficiales para WhatsApp Business (+506 6476-0290)</h3>
          <div class="wa-templates-grid">
            <div class="wa-template-box">
              <h4>1. Mensaje de Bienvenida Automático</h4>
              <div class="wa-template-text">${escapeHTML(WA_WELCOME_TEMPLATE)}</div>
              <button type="button" class="btn btn-outline btn-sm js-copy-wa-tpl" data-tpl="welcome">📋 Copiar mensaje de bienvenida</button>
            </div>
            <div class="wa-template-box">
              <h4>2. Mensaje de Ausencia (Noches y Domingos)</h4>
              <div class="wa-template-text">${escapeHTML(WA_AWAY_TEMPLATE)}</div>
              <button type="button" class="btn btn-outline btn-sm js-copy-wa-tpl" data-tpl="away">📋 Copiar mensaje de ausencia</button>
            </div>
          </div>
        </div>
      `;

      adminReportsGrid.querySelectorAll(".js-copy-wa-tpl").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const tpl = btn.getAttribute("data-tpl") === "welcome" ? WA_WELCOME_TEMPLATE : WA_AWAY_TEMPLATE;
          const ok = await copyTextToClipboard(tpl);
          const original = btn.textContent;
          btn.textContent = ok ? "✅ Plantilla copiada" : "No se pudo copiar";
          setTimeout(() => {
            btn.textContent = original;
          }, 2200);
        });
      });
    }
  }

  function syncAdminViews() {
    if (adminLoginView) adminLoginView.hidden = adminVerified;
    if (adminDashboardView) adminDashboardView.hidden = !adminVerified;
    if (adminVerified) {
      renderAdminDashboard();
    }
  }

  function openAdminModal() {
    if (!adminModalOverlay) return;
    adminModalOverlay.hidden = false;
    document.body.style.overflow = "hidden";
    if (adminLoginError) adminLoginError.textContent = "";
    syncAdminViews();
    if (!adminVerified) {
      document.getElementById("adminUser")?.focus();
    }
  }

  function closeAdminModal() {
    if (!adminModalOverlay) return;
    adminModalOverlay.hidden = true;
    document.body.style.overflow = "";
  }

  if (openAdminBtn) {
    openAdminBtn.addEventListener("click", () => {
      if (mainNav && mainNav.classList.contains("open")) {
        mainNav.classList.remove("open");
        menuToggle?.setAttribute("aria-expanded", "false");
      }
      openAdminModal();
    });
  }

  if (closeAdminBtn) {
    closeAdminBtn.addEventListener("click", closeAdminModal);
  }

  if (adminModalOverlay) {
    adminModalOverlay.addEventListener("click", (e) => {
      if (e.target === adminModalOverlay) closeAdminModal();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && adminModalOverlay && !adminModalOverlay.hidden) {
      closeAdminModal();
    }
  });

  if (adminLoginForm) {
    adminLoginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const user = (document.getElementById("adminUser")?.value || "").trim().toLowerCase();
      const pass = document.getElementById("adminPass")?.value || "";

      if (!user || !pass) {
        if (adminLoginError) adminLoginError.textContent = "Ingresa usuario y contraseña.";
        return;
      }

      if (adminLoginError) adminLoginError.textContent = "Verificando credenciales...";

      try {
        const res = await fetch("/api/admin-auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user, pass }),
        });
        const data = await res.json();

        if (res.ok && data.ok && data.token) {
          setStoredAdminToken(data.token);
          adminVerified = true;
          if (adminLoginError) adminLoginError.textContent = "";
          adminLoginForm.reset();
          syncAdminViews();
        } else {
          if (adminLoginError) {
            adminLoginError.textContent = data.error || "Usuario o contraseña incorrectos.";
          }
        }
      } catch {
        if (adminLoginError) {
          adminLoginError.textContent = "No se pudo conectar con el servidor de autenticación (/api/admin-auth).";
        }
      }
    });
  }

  if (adminLogoutBtn) {
    adminLogoutBtn.addEventListener("click", () => {
      setStoredAdminToken("");
      adminVerified = false;
      syncAdminViews();
    });
  }

  function switchAdminTab(target) {
    if (!target) return;
    document.querySelectorAll(".admin-tab").forEach((t) => {
      t.classList.toggle("active", t.getAttribute("data-atab") === target);
    });
    document.querySelectorAll(".admin-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `adminPanel-${target}`);
    });
  }

  document.querySelectorAll(".admin-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      switchAdminTab(tab.getAttribute("data-atab"));
    });
  });

  if (adminSearchInput) adminSearchInput.addEventListener("input", renderAdminDashboard);
  if (adminStatusFilter) adminStatusFilter.addEventListener("change", renderAdminDashboard);
  if (adminInvSearchInput) adminInvSearchInput.addEventListener("input", renderAdminDashboard);
  if (adminInvCatFilter) adminInvCatFilter.addEventListener("change", renderAdminDashboard);

  /* Formularios inline del panel Admin */
  if (toggleNewOrderRowBtn && adminNewOrderForm) {
    toggleNewOrderRowBtn.addEventListener("click", () => {
      adminNewOrderForm.hidden = !adminNewOrderForm.hidden;
    });
    adminNewOrderForm.addEventListener("submit", (e) => {
      e.preventDefault();
      addAdminOrderRecord({
        name: document.getElementById("newOrderName")?.value.trim(),
        phone: document.getElementById("newOrderPhone")?.value.trim(),
        email: document.getElementById("newOrderEmail")?.value.trim() || "-",
        category: document.getElementById("newOrderCategory")?.value.trim(),
        details: document.getElementById("newOrderDetails")?.value.trim(),
        price: document.getElementById("newOrderPrice")?.value,
        abono: document.getElementById("newOrderAbono")?.value,
        pay: document.getElementById("newOrderPay")?.value || "SINPE Móvil",
        delivery: "En Tienda",
        source: "Registro Manual Admin",
        status: document.getElementById("newOrderStatus")?.value || "Pendiente",
      });
      adminNewOrderForm.reset();
      adminNewOrderForm.hidden = true;
      renderAdminDashboard();
    });
  }

  if (toggleNewInvRowBtn && adminNewInvForm) {
    toggleNewInvRowBtn.addEventListener("click", () => {
      adminNewInvForm.hidden = !adminNewInvForm.hidden;
    });
    adminNewInvForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const inv = loadStorageArray(ADMIN_INV_KEY, getDefaultAdminInventory);
      const nextNum = String(inv.length + 1).padStart(3, "0");
      const name = document.getElementById("newInvName")?.value.trim() || "Ítem";
      const cat = document.getElementById("newInvCategory")?.value || "Papelería";
      const skuPrefix = cat.slice(0, 3).toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      inv.unshift({
        id: "INV-" + nextNum,
        sku: `${skuPrefix}-${nextNum}`,
        name,
        category: cat,
        stock: Number(document.getElementById("newInvStock")?.value) || 0,
        minStock: Number(document.getElementById("newInvMin")?.value) || 0,
        unit: document.getElementById("newInvUnit")?.value.trim() || "uds",
        costPrice: Number(document.getElementById("newInvCost")?.value) || 0,
        salePrice: Number(document.getElementById("newInvPrice")?.value) || 0,
      });
      saveStorageArray(ADMIN_INV_KEY, inv);
      adminNewInvForm.reset();
      adminNewInvForm.hidden = true;
      renderAdminDashboard();
    });
  }

  if (toggleNewClientRowBtn && adminNewClientForm) {
    toggleNewClientRowBtn.addEventListener("click", () => {
      adminNewClientForm.hidden = !adminNewClientForm.hidden;
    });
    adminNewClientForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const phone = document.getElementById("newClientPhone")?.value.trim() || "";
      const clients = loadStorageArray(ADMIN_CLIENTS_KEY, getDefaultAdminClients);
      const duplicate = clients.some((c) => c.phone.replace(/\D/g, "") === phone.replace(/\D/g, ""));
      if (duplicate) {
        window.alert("Este número de teléfono ya existe en el CRM de Bazar Copi Art (control anti-duplicados).");
        return;
      }
      const nextCode = "CA" + String(clients.length + 1).padStart(3, "0");
      clients.unshift({
        id: nextCode,
        name: document.getElementById("newClientName")?.value.trim() || "Cliente",
        phone,
        email: document.getElementById("newClientEmail")?.value.trim() || "-",
        channel: document.getElementById("newClientChannel")?.value || "WhatsApp",
        pay: document.getElementById("newClientPay")?.value || "SINPE Móvil",
        prefs: document.getElementById("newClientPrefs")?.value.trim() || "-",
        segment: document.getElementById("newClientSegment")?.value || "Nuevo",
        notes: "Registrado desde panel Admin",
      });
      saveStorageArray(ADMIN_CLIENTS_KEY, clients);
      adminNewClientForm.reset();
      adminNewClientForm.hidden = true;
      renderAdminDashboard();
    });
  }

  if (toggleNewMachineRowBtn && adminNewMachineForm) {
    toggleNewMachineRowBtn.addEventListener("click", () => {
      adminNewMachineForm.hidden = !adminNewMachineForm.hidden;
    });
    adminNewMachineForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const machines = loadStorageArray(ADMIN_MACHINES_KEY, getDefaultAdminMachines);
      const nextCode = "MAQ-" + String(machines.length + 1).padStart(3, "0");
      machines.unshift({
        id: nextCode,
        name: document.getElementById("newMachineName")?.value.trim() || "Equipo",
        model: document.getElementById("newMachineModel")?.value.trim() || "General",
        meterCount: Number(document.getElementById("newMachineMeter")?.value) || 0,
        supplyLevel: document.getElementById("newMachineSupply")?.value.trim() || "100%",
        lastMaintenance: new Date().toISOString().slice(0, 10),
        status: document.getElementById("newMachineStatus")?.value || "Operativa",
      });
      saveStorageArray(ADMIN_MACHINES_KEY, machines);
      adminNewMachineForm.reset();
      adminNewMachineForm.hidden = true;
      renderAdminDashboard();
    });
  }

  if (toggleNewSatRowBtn && adminNewSatForm) {
    toggleNewSatRowBtn.addEventListener("click", () => {
      adminNewSatForm.hidden = !adminNewSatForm.hidden;
    });
    adminNewSatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const sats = loadStorageArray(ADMIN_SAT_KEY, getDefaultAdminSat);
      const nextCode = "SAT" + String(sats.length + 1).padStart(3, "0");
      sats.unshift({
        id: nextCode,
        date: new Date().toISOString().slice(0, 10),
        client: document.getElementById("newSatClient")?.value.trim() || "Cliente",
        rating: Number(document.getElementById("newSatRating")?.value) || 5,
        comment: document.getElementById("newSatComment")?.value.trim() || "-",
        rebuy: document.getElementById("newSatRebuy")?.value || "Sí",
      });
      saveStorageArray(ADMIN_SAT_KEY, sats);
      adminNewSatForm.reset();
      adminNewSatForm.hidden = true;
      renderAdminDashboard();
    });
  }

  if (toggleNewCrisisRowBtn && adminNewCrisisForm) {
    toggleNewCrisisRowBtn.addEventListener("click", () => {
      adminNewCrisisForm.hidden = !adminNewCrisisForm.hidden;
    });
    adminNewCrisisForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const crises = loadStorageArray(ADMIN_CRISIS_KEY, getDefaultAdminCrisis);
      const nextCode = "SEG" + String(crises.length + 1).padStart(3, "0");
      crises.unshift({
        id: nextCode,
        date: new Date().toISOString().slice(0, 10),
        client: document.getElementById("newCrisisClient")?.value.trim() || "Cliente",
        type: document.getElementById("newCrisisType")?.value || "Video viral contra la empresa",
        channel: document.getElementById("newCrisisChannel")?.value || "WhatsApp",
        summary: document.getElementById("newCrisisSummary")?.value.trim() || "-",
        status: "En revisión",
      });
      saveStorageArray(ADMIN_CRISIS_KEY, crises);
      adminNewCrisisForm.reset();
      adminNewCrisisForm.hidden = true;
      renderAdminDashboard();
    });
  }

  /* Exportar CSV compatible con Excel (UTF-8 BOM + protección CSV injection) */
  if (exportAdminCsvBtn) {
    exportAdminCsvBtn.addEventListener("click", () => {
      const orders = loadStorageArray(ADMIN_ORDERS_KEY, getDefaultAdminOrders);
      const headers = [
        "Codigo",
        "Fecha",
        "Cliente",
        "Telefono",
        "Correo",
        "Servicio_Categoria",
        "Detalles",
        "Total_CRC",
        "Abonado_CRC",
        "Saldo_CRC",
        "Metodo_Pago",
        "Origen",
        "Estado",
      ];
      const escapeCsv = (val) => {
        const str = String(val ?? "");
        const safe = /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
        return `"${safe.replace(/"/g, '""')}"`;
      };
      const rows = orders.map((o) => {
        const price = Number(o.price) || 0;
        const abono = Number(o.abono) || 0;
        const saldo = Math.max(0, price - abono);
        return [
          o.id,
          o.date,
          o.name,
          o.phone,
          o.email,
          o.category,
          o.details,
          price,
          abono,
          saldo,
          o.pay || "SINPE Móvil",
          o.source,
          o.status,
        ]
          .map(escapeCsv)
          .join(",");
      });
      const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "bazar-copi-art-ventas-pedidos.csv";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    });
  }

  /* 11. Aviso de cookies y Analítica opcional respetuosa con la privacidad */
  const COOKIE_CONSENT_KEY = "bazar_copi_art_cookie_consent_v1";
  const cookieBanner = document.getElementById("cookieBanner");
  const cookieAcceptBtn = document.getElementById("cookieAcceptBtn");
  const cookieEssentialBtn = document.getElementById("cookieEssentialBtn");

  function enableAnalytics() {
    if (document.querySelector('script[data-bca-analytics="1"]')) return;
    window.va =
      window.va ||
      function () {
        (window.vaq = window.vaq || []).push(arguments);
      };
    const s = document.createElement("script");
    s.src = "/_vercel/insights/script.js";
    s.defer = true;
    s.dataset.bcaAnalytics = "1";
    document.head.appendChild(s);
  }

  function handleCookieChoice(choice) {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, choice);
    } catch {
      // Ignorar
    }
    if (cookieBanner) cookieBanner.hidden = true;
    if (choice === "all") {
      enableAnalytics();
    }
  }

  let savedCookieChoice = null;
  try {
    savedCookieChoice = localStorage.getItem(COOKIE_CONSENT_KEY);
  } catch {
    savedCookieChoice = null;
  }

  if (savedCookieChoice === "all") {
    enableAnalytics();
  } else if (!savedCookieChoice && cookieBanner) {
    cookieBanner.hidden = false;
  }

  if (cookieAcceptBtn) {
    cookieAcceptBtn.addEventListener("click", () => handleCookieChoice("all"));
  }
  if (cookieEssentialBtn) {
    cookieEssentialBtn.addEventListener("click", () => handleCookieChoice("essential"));
  }
});
