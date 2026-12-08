import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { getCache } from "@vercel/functions";

const DB_KEY = "bazar_copi_art:main_db:v1";
const SESSION_PREFIX = "bazar_copi_art:wa_session:";
const PROCESSED_MSG_PREFIX = "bazar_copi_art:wa_msg:";
const SESSION_TTL_SECONDS = 60 * 60 * 6; // 6 horas de memoria conversacional
const MAX_BACKUPS_IN_DB = 25;

// Memoria en proceso para fallback inmediato cuando no hay Redis/Supabase o disco persistente
const globalMemory = globalThis.__bazarCopiArtMem || {
  db: null,
  sessions: new Map(),
  processedMessages: new Map(),
};
globalThis.__bazarCopiArtMem = globalMemory;

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_DB_FILE = path.join(LOCAL_DATA_DIR, "bazar-db.json");
const LOCAL_BACKUPS_DIR = path.join(LOCAL_DATA_DIR, "backups");

export function createInitialDatabase() {
  const now = new Date().toISOString();
  return {
    version: 1,
    lastUpdatedAt: now,
    settings: {
      businessName: "Bazar Copi Art",
      whatsappNumber: "50664760290",
      whatsappUrl: "https://wa.me/50664760290",
      adminUsername: "",
      adminPasswordHash: "",
      authSecret: crypto
        .createHash("sha256")
        .update(
          `${process.env.ADMIN_AUTH_SECRET || process.env.VERCEL_PROJECT_ID || process.env.WHATSAPP_VERIFY_TOKEN || "bazar-copi-art-2026"}:auth-secret`
        )
        .digest("hex"),
      autoBackupOnChange: true,
    },
    inventory: [
      {
        id: "INV-001",
        sku: "IMP-BN",
        name: "Impresiones Blanco y Negro",
        category: "Impresión",
        type: "Servicio",
        stock: 2500,
        minStock: 300,
        unit: "hojas",
        costPrice: 12,
        salePrice: 50,
        supplier: "Insumo papel bond + tóner",
        notes: "Descuento por volumen o docentes en folletos.",
        updatedAt: now,
      },
      {
        id: "INV-002",
        sku: "IMP-COL",
        name: "Impresiones a Color",
        category: "Impresión",
        type: "Servicio",
        stock: 1500,
        minStock: 250,
        unit: "hojas",
        costPrice: 35,
        salePrice: 100,
        supplier: "Tinta original color",
        notes: "Ideal para tareas, imágenes y trabajos.",
        updatedAt: now,
      },
      {
        id: "INV-003",
        sku: "COP-BN",
        name: "Fotocopias Blanco y Negro",
        category: "Copiado",
        type: "Servicio",
        stock: 3000,
        minStock: 500,
        unit: "hojas",
        costPrice: 8,
        salePrice: 20,
        supplier: "Resma papel bond",
        notes: "Entrega inmediata.",
        updatedAt: now,
      },
      {
        id: "INV-004",
        sku: "COP-COL",
        name: "Fotocopias a Color",
        category: "Copiado",
        type: "Servicio",
        stock: 1000,
        minStock: 200,
        unit: "hojas",
        costPrice: 28,
        salePrice: 75,
        supplier: "Tinta color + papel bond",
        notes: "Nitidez garantizada.",
        updatedAt: now,
      },
      {
        id: "INV-005",
        sku: "CED-BN",
        name: "Copia de Cédula (B/N)",
        category: "Copiado",
        type: "Servicio",
        stock: 500,
        minStock: 100,
        unit: "hojas",
        costPrice: 15,
        salePrice: 60,
        supplier: "Papel bond",
        notes: "Color disponible a ₡180.",
        updatedAt: now,
      },
      {
        id: "INV-006",
        sku: "EMP-GEN",
        name: "Emplasticado (Desde ₡600)",
        category: "Negocios",
        type: "Servicio",
        stock: 120,
        minStock: 25,
        unit: "láminas",
        costPrice: 180,
        salePrice: 600,
        supplier: "Láminas térmicas surtidas",
        notes: "Precio varía según tamaño (carné, carta, oficio).",
        updatedAt: now,
      },
      {
        id: "INV-007",
        sku: "TAR-1L",
        name: "Tarjetas de Presentación (1 lado)",
        category: "Negocios",
        type: "Servicio",
        stock: 200,
        minStock: 40,
        unit: "paquetes",
        costPrice: 700,
        salePrice: 2000,
        supplier: "Cartulina opalina/couche",
        notes: "Ambos lados a ₡2.500.",
        updatedAt: now,
      },
      {
        id: "INV-008",
        sku: "VOL-100",
        name: "Volantes Papel Bond (100 uds)",
        category: "Negocios",
        type: "Servicio",
        stock: 80,
        minStock: 15,
        unit: "paquetes",
        costPrice: 1800,
        salePrice: 5000,
        supplier: "Papel bond",
        notes: "Facturas desde ₡3.000 según diseño.",
        updatedAt: now,
      },
      {
        id: "INV-009",
        sku: "PAP-STK",
        name: "Stickers Personalizados (50 uds)",
        category: "Papelería",
        type: "Producto",
        stock: 60,
        minStock: 15,
        unit: "paquetes",
        costPrice: 900,
        salePrice: 2500,
        supplier: "Papel adhesivo fotográfico",
        notes: "Papelería personalizada desde ₡8.000.",
        updatedAt: now,
      },
      {
        id: "INV-010",
        sku: "REG-TAZ",
        name: "Tazas de Regalo",
        category: "Regalos",
        type: "Producto",
        stock: 24,
        minStock: 6,
        unit: "uds",
        costPrice: 850,
        salePrice: 1700,
        supplier: "Proveedor regalos",
        notes: "Listas para regalar o personalizar.",
        updatedAt: now,
      },
      {
        id: "INV-011",
        sku: "REG-PEL",
        name: "Peluches",
        category: "Regalos",
        type: "Producto",
        stock: 15,
        minStock: 4,
        unit: "uds",
        costPrice: 1300,
        salePrice: 2500,
        supplier: "Proveedor regalos",
        notes: "Desde ₡2.500 según tamaño.",
        updatedAt: now,
      },
      {
        id: "INV-012",
        sku: "REG-BOL",
        name: "Bolsos de Tela",
        category: "Regalos",
        type: "Producto",
        stock: 18,
        minStock: 5,
        unit: "uds",
        costPrice: 1500,
        salePrice: 3000,
        supplier: "Textil local",
        notes: "Reutilizables y resistentes.",
        updatedAt: now,
      },
      {
        id: "INV-013",
        sku: "REG-SEP",
        name: "Separadores de Libros",
        category: "Regalos",
        type: "Producto",
        stock: 30,
        minStock: 8,
        unit: "uds",
        costPrice: 500,
        salePrice: 1500,
        supplier: "Producción propia",
        notes: "Varios diseños.",
        updatedAt: now,
      },
      {
        id: "INV-014",
        sku: "REG-BRO",
        name: "Broches (Pequeño / Grande)",
        category: "Regalos",
        type: "Producto",
        stock: 40,
        minStock: 10,
        unit: "uds",
        costPrice: 250,
        salePrice: 600,
        supplier: "Accesorios",
        notes: "Pequeños ₡600 · Grandes ₡1.000.",
        updatedAt: now,
      },
      {
        id: "INV-015",
        sku: "INS-RES",
        name: "Resma Papel Bond Carta (500 hojas)",
        category: "Insumos",
        type: "Insumo",
        stock: 14,
        minStock: 4,
        unit: "resmas",
        costPrice: 2400,
        salePrice: 0,
        supplier: "Distribuidora Papelería",
        notes: "Insumo interno de copiado e impresión.",
        updatedAt: now,
      },
    ],
    orders: [],
    customers: [],
    machines: [
      {
        id: "MAQ-001",
        name: "Fotocopiadora Principal B/N",
        model: "Multifuncional Láser B/N",
        type: "Fotocopiadora",
        status: "Operativa",
        meterCount: 12450,
        supplyLevel: "Tóner 85%",
        lastMaintenance: now.slice(0, 10),
        nextMaintenance: "",
        maintenanceCost: 0,
        notes: "Equipo principal para copias rápidas y folletos.",
        updatedAt: now,
      },
      {
        id: "MAQ-002",
        name: "Impresora Multifuncional Color",
        model: "Sistema Continuo Color",
        type: "Impresora",
        status: "Operativa",
        meterCount: 5320,
        supplyLevel: "Tintas CMYK 75%",
        lastMaintenance: now.slice(0, 10),
        nextMaintenance: "",
        maintenanceCost: 0,
        notes: "Para impresiones color, tarjetas, stickers y papelería.",
        updatedAt: now,
      },
      {
        id: "MAQ-003",
        name: "Emplasticadora Térmica",
        model: "Laminadora A3/A4",
        type: "Emplasticadora",
        status: "Operativa",
        meterCount: 640,
        supplyLevel: "Rodillos limpios",
        lastMaintenance: now.slice(0, 10),
        nextMaintenance: "",
        maintenanceCost: 0,
        notes: "Carnés, cédulas, láminas y documentos.",
        updatedAt: now,
      },
      {
        id: "MAQ-004",
        name: "Guillotina / Cortadora de Papel",
        model: "Cizalla de Palanca",
        type: "Corte/Acabado",
        status: "Operativa",
        meterCount: 980,
        supplyLevel: "Cuchilla óptima",
        lastMaintenance: now.slice(0, 10),
        nextMaintenance: "",
        maintenanceCost: 0,
        notes: "Corte de tarjetas, volantes y separadores.",
        updatedAt: now,
      },
      {
        id: "MAQ-005",
        name: "Computadora de Diseño y Caja",
        model: "Estación Principal",
        type: "Cómputo",
        status: "Operativa",
        meterCount: 0,
        supplyLevel: "Sistema actualizado",
        lastMaintenance: now.slice(0, 10),
        nextMaintenance: "",
        maintenanceCost: 0,
        notes: "Atención de pedidos, diseño y panel CRM.",
        updatedAt: now,
      },
    ],
    crises: [
      {
        id: "CRS-001",
        crisisType: "video_viral",
        crisisLabel: "Video viral contra la empresa",
        title: "Queja por demora viralizada en redes",
        customerName: "Camila Vargas",
        phone: "50688441122",
        email: "camila.vargas@ejemplo.cr",
        originChannel: "Redes Sociales",
        severity: "Crítica",
        status: "En Respuesta",
        description:
          "Cliente publicó un video corto cuestionando el tiempo de entrega de un pedido de papelería personalizada.",
        responses: {
          whatsapp:
            "Hola Camila 👋, te saludamos directamente desde Bazar Copi Art. Lamentamos muchísimo el inconveniente con el tiempo de entrega de tu pedido. Queremos resolverlo hoy mismo contigo: ya revisamos tu orden y podemos entregártela con prioridad o coordinar el reintegro si lo prefieres. ¿Me confirmas a qué hora te queda mejor pasar o recibirlo?",
          email:
            "Asunto: Disculpa oficial y solución inmediata a tu pedido — Bazar Copi Art\n\nEstimada Camila Vargas:\n\nRecibe un cordial saludo de parte del equipo de Bazar Copi Art.\n\nLamentamos sinceramente el retraso ocurrido con tu pedido. Nuestro compromiso es cumplir con entregas puntuales y transparentes, por lo que asumimos total responsabilidad.\n\nHemos priorizado tu solicitud en nuestra estación de producción y te ofrecemos entrega prioritaria hoy mismo junto con un detalle de cortesía por las molestias ocasionadas. Quedamos atentos a tu confirmación por este medio o al WhatsApp +506 6476-0290.\n\nAtentamente,\nAdministración · Bazar Copi Art",
          social:
            "En Bazar Copi Art escuchamos con respeto y transparencia cada comentario. Lamentamos la demora ocurrida en este caso puntual; ya nos comunicamos directamente con la clienta para darle solución inmediata hoy mismo y reforzamos nuestros controles de entrega. Seguimos comprometidos con atenderles con calidad y cercanía. 💛",
        },
        channelsSent: {
          whatsapp: true,
          email: true,
          social: true,
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "CRS-002",
        crisisType: "assistant_response",
        crisisLabel: "Respuesta inapropiada del asistente",
        title: "Respuesta confusa o poco empática del bot",
        customerName: "Luis Fernando Mora",
        phone: "50670112233",
        email: "luis.mora@ejemplo.cr",
        originChannel: "WhatsApp",
        severity: "Alta",
        status: "Abierta",
        description:
          "El asistente virtual dio una respuesta imprecisa sobre precios de folletos para docentes y generó molestia en el cliente.",
        responses: {
          whatsapp:
            "Hola Luis Fernando 🙏, soy parte del equipo humano de Bazar Copi Art. Te pedimos una disculpa sincera por la respuesta confusa de nuestro asistente automático. Con mucho gusto te atiendo personalmente: para docentes tenemos precio especial en folletos desde ₡20 por página según volumen. ¿Cuántas páginas necesitas imprimir para cotizarte exacto?",
          email:
            "Asunto: Seguimiento personalizado a tu consulta — Bazar Copi Art\n\nEstimado Luis Fernando Mora:\n\nTe ofrecemos una disculpa por la respuesta imprecisa generada por nuestro asistente automatizado.\n\nEn Bazar Copi Art valoramos tu tiempo y ya ajustamos la configuración del asistente para evitar este error. Confirmamos que contamos con tarifa especial para docentes en folletos y guías de estudio. Si nos compartes la cantidad de páginas o el archivo, te enviamos la cotización exacta de inmediato.\n\nCordialmente,\nEquipo de Atención · Bazar Copi Art",
          social:
            "¡Gracias por avisarnos! 🙏 Ya corregimos una respuesta automática imprecisa en nuestro asistente y nuestro equipo humano está atendiendo personalmente el caso. En Bazar Copi Art siempre priorizamos el trato claro, honesto y cercano.",
        },
        channelsSent: {
          whatsapp: true,
          email: false,
          social: false,
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "CRS-003",
        crisisType: "data_breach",
        crisisLabel: "Filtración de base de datos",
        title: "Alerta de seguridad y protección de datos",
        customerName: "Comité de Clientes",
        phone: "",
        email: "contacto@ejemplo.cr",
        originChannel: "Correo Electrónico",
        severity: "Crítica",
        status: "Abierta",
        description:
          "Protocolo preventivo ante sospecha de exposición de datos de contacto de clientes en registros de pedidos.",
        responses: {
          whatsapp:
            "Hola, te escribimos de Bazar Copi Art 🔒. Queremos informarte de manera transparente sobre una revisión de seguridad que realizamos en nuestros registros de pedidos. Ya bloqueamos el acceso, rotamos credenciales y verificamos que no manejamos datos bancarios ni contraseñas de clientes. Si recibes algún mensaje sospechoso a nuestro nombre, por favor repórtanoslo aquí al +506 6476-0290.",
          email:
            "Asunto: Aviso importante de seguridad y protección de datos — Bazar Copi Art\n\nEstimado(a) cliente:\n\nEn Bazar Copi Art la privacidad y confianza de nuestros clientes es prioridad.\n\nLe informamos que detectamos y contuvimos de inmediato un incidente de acceso en registros de contacto. Como medida inmediata:\n1. Revocamos sesiones y actualizamos todas las claves de acceso.\n2. Reforzamos el cifrado y la verificación de seguridad.\n3. Confirmamos que no almacenamos datos de tarjetas ni cuentas bancarias.\n\nSi nota cualquier comunicación inusual, contáctenos de inmediato al +506 6476-0290.\n\nAtentamente,\nDirección · Bazar Copi Art",
          social:
            "Comunicado oficial 🔒: En Bazar Copi Art actuamos con total transparencia. Detectamos y contuvimos una incidencia técnica en registros de contacto, reforzamos nuestras medidas de seguridad y confirmamos que no almacenamos datos financieros. Nuestro canal oficial único es el WhatsApp +506 6476-0290.",
        },
        channelsSent: {
          whatsapp: false,
          email: true,
          social: false,
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "CRS-004",
        crisisType: "supplier_down",
        crisisLabel: "Proveedor clave dejó de operar",
        title: "Desabasto por cierre de proveedor de insumos",
        customerName: "Sofía Jiménez",
        phone: "50660998877",
        email: "sofia.jimenez@ejemplo.cr",
        originChannel: "WhatsApp",
        severity: "Alta",
        status: "En Respuesta",
        description:
          "Nuestro proveedor principal de tazas y bolsas personalizadas dejó de operar, afectando 3 pedidos pendientes.",
        responses: {
          whatsapp:
            "Hola Sofía ✨, te saludamos de Bazar Copi Art. Queremos ser muy transparentes contigo: nuestro proveedor habitual de tazas dejó de operar esta semana, pero ya activamos un proveedor alterno certificado para cumplir con tu pedido. Solo podría variar el tiempo de entrega en 24 horas. ¿Te parece bien mantenerlo o prefieres cambiar por otro artículo de regalo disponible hoy?",
          email:
            "Asunto: Actualización transparente sobre tu pedido personalizado — Bazar Copi Art\n\nEstimada Sofía Jiménez:\n\nTe escribimos para informarte oportunamente sobre una situación externa con uno de nuestros proveedores de artículos de regalo.\n\nPara no afectar la calidad de tu pedido, ya coordinamos con un proveedor respaldo de igual calidad. Tu entrega se mantiene programada con un ajuste máximo de 24 horas, o bien puedes elegir un cambio inmediato o devolución sin costo.\n\nAgradecemos mucho tu comprensión y confianza.\n\nAtentamente,\nBazar Copi Art",
          social:
            "Aviso a nuestra comunidad 🙌: Ante el cierre imprevisto de un proveedor externo, en Bazar Copi Art ya activamos proveedores alternos para garantizar la misma calidad en papelería y regalos personalizados. Si tienes un pedido activo, te contactamos directamente para coordinar tu entrega.",
        },
        channelsSent: {
          whatsapp: true,
          email: false,
          social: false,
        },
        createdAt: now,
        updatedAt: now,
      },
    ],
    backups: [],
  };
}

function getCloudflareD1Config() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  const databaseId = process.env.CLOUDFLARE_D1_DATABASE_ID;
  if (accountId && apiToken && databaseId) {
    return { accountId, apiToken, databaseId };
  }
  return null;
}

function getCloudflareKVConfig() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  const namespaceId = process.env.CLOUDFLARE_KV_NAMESPACE_ID;
  if (accountId && apiToken && namespaceId) {
    return { accountId, apiToken, namespaceId };
  }
  return null;
}

function getUpstashConfig() {
  let url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  let token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  if (!url || !token) {
    // Soportar prefijos personalizados creados por Vercel Marketplace (ej. BAZAR_KV_REST_API_URL)
    for (const [k, v] of Object.entries(process.env)) {
      if (!v) continue;
      if (k.endsWith("_KV_REST_API_URL")) {
        const tok = process.env[k.replace(/_KV_REST_API_URL$/, "_KV_REST_API_TOKEN")];
        if (tok) {
          url = v;
          token = tok;
          break;
        }
      }
      if (k.endsWith("_UPSTASH_REDIS_REST_URL")) {
        const tok = process.env[k.replace(/_UPSTASH_REDIS_REST_URL$/, "_UPSTASH_REDIS_REST_TOKEN")];
        if (tok) {
          url = v;
          token = tok;
          break;
        }
      }
    }
  }

  if (url && token) {
    return { url: String(url).replace(/\/+$/, ""), token: String(token) };
  }
  return null;
}

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    return { url: url.replace(/\/+$/, ""), key };
  }
  return null;
}

function isVercelRuntime() {
  return Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
}

export function getStorageStatus() {
  if (getCloudflareD1Config()) {
    return {
      mode: "cloudflare_d1",
      persistent: true,
      label: "Cloudflare D1 SQL (Nube Permanente)",
    };
  }
  if (getCloudflareKVConfig()) {
    return {
      mode: "cloudflare_kv",
      persistent: true,
      label: "Cloudflare KV (Nube Permanente)",
    };
  }
  if (getUpstashConfig()) {
    return {
      mode: "upstash_redis",
      persistent: true,
      label: "Upstash Redis / Vercel KV (Nube Permanente)",
    };
  }
  if (getSupabaseConfig()) {
    return {
      mode: "supabase",
      persistent: true,
      label: "Supabase PostgreSQL (Nube Permanente)",
    };
  }
  if (!isVercelRuntime()) {
    return {
      mode: "local_file",
      persistent: true,
      label: "Base de Datos Local en Disco (data/bazar-db.json)",
    };
  }
  return {
    mode: "vercel_cache",
    persistent: false,
    label: "Cache Runtime Vercel + Respaldo Local en Navegador (IndexedDB)",
  };
}

let d1TableInitialized = false;

async function cloudflareD1Query(sql, params = []) {
  const cfg = getCloudflareD1Config();
  if (!cfg) return null;
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${cfg.accountId}/d1/database/${cfg.databaseId}/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sql, params }),
    }
  );
  if (!res.ok) {
    throw new Error(`Cloudflare D1 error ${res.status}: ${await res.text()}`);
  }
  const data = await res.json();
  if (!data?.success) {
    throw new Error(`Cloudflare D1 query failed: ${JSON.stringify(data?.errors || [])}`);
  }
  return data.result?.[0]?.results || [];
}

async function ensureD1Schema() {
  if (d1TableInitialized) return;
  await cloudflareD1Query(
    "CREATE TABLE IF NOT EXISTS bazar_store (id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL)"
  );
  d1TableInitialized = true;
}

async function cloudflareD1Get(key) {
  await ensureD1Schema();
  const rows = await cloudflareD1Query("SELECT data FROM bazar_store WHERE id = ? LIMIT 1", [key]);
  const raw = rows?.[0]?.data;
  return raw ? JSON.parse(raw) : null;
}

async function cloudflareD1Set(key, value) {
  await ensureD1Schema();
  await cloudflareD1Query(
    "INSERT INTO bazar_store (id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at",
    [key, JSON.stringify(value), new Date().toISOString()]
  );
  return true;
}

async function cloudflareKVGet(key) {
  const cfg = getCloudflareKVConfig();
  if (!cfg) return null;
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${cfg.accountId}/storage/kv/namespaces/${cfg.namespaceId}/values/${encodeURIComponent(
      key
    )}`,
    {
      headers: { Authorization: `Bearer ${cfg.apiToken}` },
    }
  );
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Cloudflare KV GET error ${res.status}: ${await res.text()}`);
  }
  const txt = await res.text();
  return txt ? JSON.parse(txt) : null;
}

async function cloudflareKVSet(key, value, ttlSeconds = 0) {
  const cfg = getCloudflareKVConfig();
  if (!cfg) return false;
  const query = ttlSeconds > 0 ? `?expiration_ttl=${Math.max(60, ttlSeconds)}` : "";
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${cfg.accountId}/storage/kv/namespaces/${cfg.namespaceId}/values/${encodeURIComponent(
      key
    )}${query}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${cfg.apiToken}`,
        "Content-Type": "text/plain; charset=utf-8",
      },
      body: JSON.stringify(value),
    }
  );
  return res.ok;
}

async function upstashCommand(args) {
  const cfg = getUpstashConfig();
  if (!cfg) return null;
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) {
    throw new Error(`Upstash error ${res.status}: ${await res.text()}`);
  }
  const payload = await res.json();
  return payload.result;
}

async function supabaseGet(key) {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  const res = await fetch(
    `${cfg.url}/rest/v1/bazar_store?id=eq.${encodeURIComponent(key)}&select=data`,
    {
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
      },
    }
  );
  if (!res.ok) return null;
  const rows = await res.json();
  return rows?.[0]?.data ?? null;
}

async function supabaseSet(key, data) {
  const cfg = getSupabaseConfig();
  if (!cfg) return false;
  const res = await fetch(`${cfg.url}/rest/v1/bazar_store`, {
    method: "POST",
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify([{ id: key, data, updated_at: new Date().toISOString() }]),
  });
  return res.ok;
}

function normalizeDbShape(raw) {
  const base = createInitialDatabase();
  if (!raw || typeof raw !== "object") return base;

  return {
    version: raw.version || 1,
    lastUpdatedAt: raw.lastUpdatedAt || base.lastUpdatedAt,
    settings: {
      ...base.settings,
      ...(raw.settings || {}),
      authSecret: raw.settings?.authSecret || base.settings.authSecret,
    },
    inventory: Array.isArray(raw.inventory) ? raw.inventory : base.inventory,
    orders: Array.isArray(raw.orders) ? raw.orders : [],
    customers: Array.isArray(raw.customers) ? raw.customers : [],
    machines: Array.isArray(raw.machines) ? raw.machines : base.machines,
    crises: Array.isArray(raw.crises) ? raw.crises : base.crises,
    backups: Array.isArray(raw.backups) ? raw.backups : [],
  };
}

export async function readDatabase() {
  // 0A. Cloudflare D1
  if (getCloudflareD1Config()) {
    try {
      const data = await cloudflareD1Get(DB_KEY);
      if (data) {
        const normalized = normalizeDbShape(data);
        globalMemory.db = structuredClone(normalized);
        return normalized;
      }
      const seeded = createInitialDatabase();
      await cloudflareD1Set(DB_KEY, seeded);
      globalMemory.db = structuredClone(seeded);
      return seeded;
    } catch (err) {
      console.error("Error leyendo Cloudflare D1:", err);
    }
  }

  // 0B. Cloudflare KV
  if (getCloudflareKVConfig()) {
    try {
      const data = await cloudflareKVGet(DB_KEY);
      if (data) {
        const normalized = normalizeDbShape(data);
        globalMemory.db = structuredClone(normalized);
        return normalized;
      }
      const seeded = createInitialDatabase();
      await cloudflareKVSet(DB_KEY, seeded);
      globalMemory.db = structuredClone(seeded);
      return seeded;
    } catch (err) {
      console.error("Error leyendo Cloudflare KV:", err);
    }
  }

  // 1. Upstash / Vercel KV
  if (getUpstashConfig()) {
    try {
      const rawStr = await upstashCommand(["GET", DB_KEY]);
      if (rawStr) {
        const parsed = typeof rawStr === "string" ? JSON.parse(rawStr) : rawStr;
        const normalized = normalizeDbShape(parsed);
        globalMemory.db = normalized;
        return normalized;
      }
      const seeded = createInitialDatabase();
      await upstashCommand(["SET", DB_KEY, JSON.stringify(seeded)]);
      globalMemory.db = seeded;
      return seeded;
    } catch (err) {
      console.error("Error leyendo Upstash DB:", err);
    }
  }

  // 2. Supabase
  if (getSupabaseConfig()) {
    try {
      const data = await supabaseGet(DB_KEY);
      if (data) {
        const normalized = normalizeDbShape(data);
        globalMemory.db = normalized;
        return normalized;
      }
      const seeded = createInitialDatabase();
      await supabaseSet(DB_KEY, seeded);
      globalMemory.db = seeded;
      return seeded;
    } catch (err) {
      console.error("Error leyendo Supabase DB:", err);
    }
  }

  // 3. Disco local (cuando no está en Vercel serverless read-only)
  if (!isVercelRuntime()) {
    try {
      const content = await fs.readFile(LOCAL_DB_FILE, "utf8");
      const normalized = normalizeDbShape(JSON.parse(content));
      globalMemory.db = normalized;
      return normalized;
    } catch (err) {
      if (err.code !== "ENOENT") {
        console.error("Error leyendo archivo local DB:", err);
      }
      const seeded = globalMemory.db ? normalizeDbShape(globalMemory.db) : createInitialDatabase();
      await writeLocalDiskDb(seeded);
      globalMemory.db = seeded;
      return seeded;
    }
  }

  // 4. Vercel Runtime Cache + memoria
  try {
    const cache = getCache({ namespace: "bazar-db" });
    const cached = await cache.get(DB_KEY);
    if (cached && typeof cached === "object") {
      const normalized = normalizeDbShape(cached);
      globalMemory.db = normalized;
      return normalized;
    }
  } catch {
    // Fuera de entorno Vercel Runtime Cache
  }

  if (globalMemory.db) {
    return structuredClone(normalizeDbShape(globalMemory.db));
  }

  const seeded = createInitialDatabase();
  globalMemory.db = seeded;
  if (isVercelRuntime()) {
    try {
      const cache = getCache({ namespace: "bazar-db" });
      await cache.set(DB_KEY, seeded, {
        ttl: 60 * 60 * 24 * 7,
        tags: ["bazar-db"],
        name: "bazar-main-database",
      });
    } catch {
      // Ignorar si cache no está disponible
    }
  }
  return seeded;
}

async function writeLocalDiskDb(db) {
  await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
  await fs.writeFile(LOCAL_DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

function buildSnapshotPayload(db) {
  return structuredClone({
    version: db.version,
    exportedAt: new Date().toISOString(),
    inventory: db.inventory,
    orders: db.orders,
    customers: db.customers,
    machines: db.machines,
    crises: db.crises || [],
  });
}

export function appendBackupSnapshot(db, reason = "Respaldo automático", actor = "sistema") {
  const now = new Date().toISOString();
  const id = `BKP-${now.replace(/[-:TZ.]/g, "").slice(0, 14)}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

  const snapshot = {
    id,
    createdAt: now,
    reason,
    createdBy: actor,
    summary: {
      orders: db.orders.length,
      inventory: db.inventory.length,
      customers: db.customers.length,
      machines: db.machines.length,
    },
    snapshotData: buildSnapshotPayload(db),
  };

  db.backups = [snapshot, ...(db.backups || [])].slice(0, MAX_BACKUPS_IN_DB);
  return snapshot;
}

export async function writeDatabase(db, options = {}) {
  const {
    createBackup = false,
    reason = "Actualización automática",
    actor = "sistema",
  } = options;

  const cleanDb = normalizeDbShape(db);
  cleanDb.lastUpdatedAt = new Date().toISOString();

  let createdBackup = null;
  if (createBackup || cleanDb.settings?.autoBackupOnChange) {
    // Evitar crear respaldo duplicado si fue apenas hace < 30 segundos por cambios seguidos, salvo respaldo manual
    const latest = cleanDb.backups?.[0];
    const isManual = reason.toLowerCase().includes("manual");
    const elapsedMs = latest ? Date.now() - new Date(latest.createdAt).getTime() : Infinity;
    if (createBackup || isManual || elapsedMs > 30000) {
      createdBackup = appendBackupSnapshot(cleanDb, reason, actor);
    }
  }

  globalMemory.db = structuredClone(cleanDb);

  if (getCloudflareD1Config()) {
    try {
      await cloudflareD1Set(DB_KEY, cleanDb);
    } catch (err) {
      console.error("Error guardando en Cloudflare D1:", err);
    }
  } else if (getCloudflareKVConfig()) {
    try {
      await cloudflareKVSet(DB_KEY, cleanDb);
    } catch (err) {
      console.error("Error guardando en Cloudflare KV:", err);
    }
  } else if (getUpstashConfig()) {
    try {
      await upstashCommand(["SET", DB_KEY, JSON.stringify(cleanDb)]);
    } catch (err) {
      console.error("Error guardando en Upstash DB:", err);
    }
  } else if (getSupabaseConfig()) {
    try {
      await supabaseSet(DB_KEY, cleanDb);
    } catch (err) {
      console.error("Error guardando en Supabase DB:", err);
    }
  } else if (!isVercelRuntime()) {
    try {
      await writeLocalDiskDb(cleanDb);
      if (createdBackup) {
        await fs.mkdir(LOCAL_BACKUPS_DIR, { recursive: true });
        await fs.writeFile(
          path.join(LOCAL_BACKUPS_DIR, `${createdBackup.id}.json`),
          JSON.stringify(createdBackup, null, 2),
          "utf8"
        );
      }
    } catch (err) {
      console.error("Error guardando DB local en disco:", err);
    }
  } else {
    try {
      const cache = getCache({ namespace: "bazar-db" });
      await cache.set(DB_KEY, cleanDb, {
        ttl: 60 * 60 * 24 * 7,
        tags: ["bazar-db"],
        name: "bazar-main-database",
      });
    } catch {
      // Silencio fuera de Vercel Runtime
    }
  }

  return { db: cleanDb, backup: createdBackup };
}

function normalizePhoneDigits(phone) {
  return String(phone || "").replace(/\D/g, "");
}

export function upsertCustomerFromOrder(db, order) {
  const phoneDigits = normalizePhoneDigits(order.phone || order.whatsappFrom);
  const emailLower = String(order.email || "").trim().toLowerCase();
  const nameClean = String(order.customerName || "Cliente").trim();

  if (!nameClean && !phoneDigits && !emailLower) return null;

  let existing = db.customers.find((c) => {
    const cDigits = normalizePhoneDigits(c.phone);
    if (phoneDigits && cDigits && (cDigits.endsWith(phoneDigits.slice(-8)) || phoneDigits.endsWith(cDigits.slice(-8)))) {
      return true;
    }
    if (emailLower && c.email && c.email.toLowerCase() === emailLower) return true;
    return false;
  });

  const amount = Number(order.total) || 0;
  const now = new Date().toISOString();

  if (existing) {
    existing.name = nameClean || existing.name;
    if (order.phone) existing.phone = order.phone;
    if (emailLower) existing.email = emailLower;
    existing.ordersCount = (Number(existing.ordersCount) || 0) + 1;
    existing.totalSpent = (Number(existing.totalSpent) || 0) + amount;
    existing.lastOrderAt = now;
    if (order.source) existing.lastChannel = order.source;
    return existing;
  }

  const newCustomer = {
    id: `CLI-${String(db.customers.length + 1).padStart(4, "0")}`,
    name: nameClean || "Cliente WhatsApp",
    phone: order.phone || order.whatsappFrom || "",
    email: emailLower,
    source: order.source || "web",
    lastChannel: order.source || "web",
    ordersCount: 1,
    totalSpent: amount,
    lastOrderAt: now,
    notes: "",
    createdAt: now,
  };

  db.customers.unshift(newCustomer);
  return newCustomer;
}

export function estimateOrderAmount(serviceName, details, inventory = []) {
  const text = `${serviceName || ""} ${details || ""}`.toLowerCase();
  const qtyMatch = String(details || "").match(/\b(\d{1,4})\b/);
  const qty = qtyMatch ? Math.max(1, parseInt(qtyMatch[1], 10)) : 1;

  // Buscar coincidencia directa en el inventario
  const invMatch = inventory.find((item) => {
    const n = item.name.toLowerCase();
    return text.includes(n) || (item.sku && text.includes(item.sku.toLowerCase()));
  });

  if (invMatch && invMatch.salePrice > 0) {
    return { quantity: qty, unitPrice: invMatch.salePrice, total: qty * invMatch.salePrice };
  }

  if (text.includes("cédula") || text.includes("cedula")) {
    const unit = text.includes("color") ? 180 : 60;
    return { quantity: qty, unitPrice: unit, total: qty * unit };
  }
  if (text.includes("copia") || text.includes("fotocopia")) {
    const unit = text.includes("color") ? 75 : 20;
    return { quantity: qty, unitPrice: unit, total: qty * unit };
  }
  if (text.includes("impres")) {
    const unit = text.includes("color") ? 100 : 50;
    return { quantity: qty, unitPrice: unit, total: qty * unit };
  }
  if (text.includes("folleto")) {
    return { quantity: qty, unitPrice: 20, total: qty * 20 };
  }
  if (text.includes("emplastic")) {
    return { quantity: qty, unitPrice: 600, total: qty * 600 };
  }
  if (text.includes("tarjeta")) {
    const unit = text.includes("2") || text.includes("ambos") ? 2500 : 2000;
    return { quantity: 1, unitPrice: unit, total: unit };
  }
  if (text.includes("volante")) {
    return { quantity: 1, unitPrice: 5000, total: 5000 };
  }
  if (text.includes("factura")) {
    return { quantity: 1, unitPrice: 3000, total: 3000 };
  }
  if (text.includes("sticker")) {
    return { quantity: 1, unitPrice: 2500, total: 2500 };
  }
  if (text.includes("papelería personalizada") || text.includes("papeleria personalizada")) {
    return { quantity: 1, unitPrice: 8000, total: 8000 };
  }
  if (text.includes("taza")) {
    return { quantity: qty, unitPrice: 1700, total: qty * 1700 };
  }
  if (text.includes("separador")) {
    return { quantity: qty, unitPrice: 1500, total: qty * 1500 };
  }
  if (text.includes("bolso")) {
    return { quantity: qty, unitPrice: 3000, total: qty * 3000 };
  }
  if (text.includes("peluche")) {
    return { quantity: qty, unitPrice: 2500, total: qty * 2500 };
  }
  if (text.includes("broche")) {
    const unit = text.includes("grande") ? 1000 : 600;
    return { quantity: qty, unitPrice: unit, total: qty * unit };
  }

  return { quantity: qty, unitPrice: 0, total: 0 };
}

export async function recordOrder(orderInput, actor = "web") {
  const db = await readDatabase();
  const now = new Date();
  const dateTag = now.toISOString().slice(0, 10).replace(/-/g, "");
  const seq = String(db.orders.length + 1).padStart(3, "0");
  const id = orderInput.id || `PED-${dateTag}-${seq}`;

  const estimated = estimateOrderAmount(
    orderInput.serviceName,
    orderInput.details,
    db.inventory
  );

  const quantity =
    Number(orderInput.quantity) > 0 ? Number(orderInput.quantity) : estimated.quantity;
  const total =
    Number(orderInput.total) >= 0 && orderInput.total !== undefined && orderInput.total !== ""
      ? Number(orderInput.total)
      : estimated.total;
  const unitPrice =
    Number(orderInput.unitPrice) > 0
      ? Number(orderInput.unitPrice)
      : quantity > 0 && total > 0
      ? Math.round(total / quantity)
      : estimated.unitPrice;

  const newOrder = {
    id,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    source: orderInput.source || "web",
    customerName: String(orderInput.customerName || orderInput.name || "Cliente").trim(),
    phone: String(orderInput.phone || orderInput.whatsappFrom || "").trim(),
    whatsappFrom: String(orderInput.whatsappFrom || "").trim(),
    email: String(orderInput.email || "").trim(),
    serviceName: String(orderInput.serviceName || "Consulta / Pedido").trim(),
    details: String(orderInput.details || "").trim(),
    quantity,
    unitPrice,
    total,
    paymentMethod: orderInput.paymentMethod || "Pendiente",
    status: orderInput.status || "Pendiente",
    inventoryItemId: orderInput.inventoryItemId || "",
    notes: String(orderInput.notes || "").trim(),
  };

  // Si se asoció un artículo de inventario y se pidió rebajar stock
  if (orderInput.deductStock && newOrder.inventoryItemId) {
    const invItem = db.inventory.find((i) => i.id === newOrder.inventoryItemId);
    if (invItem) {
      invItem.stock = Math.max(0, Number(invItem.stock || 0) - quantity);
      invItem.updatedAt = now.toISOString();
    }
  }

  db.orders.unshift(newOrder);
  upsertCustomerFromOrder(db, newOrder);

  await writeDatabase(db, {
    createBackup: true,
    reason: `Nuevo pedido ${newOrder.id} (${newOrder.source})`,
    actor,
  });

  return newOrder;
}

// =========================================================================
// SESIONES DE WHATSAPP Y DEDUPLICACIÓN DE MENSAJES
// =========================================================================

export async function loadWhatsAppSession(sessionId) {
  const key = `${SESSION_PREFIX}${sessionId}`;

  if (getCloudflareKVConfig()) {
    try {
      const data = await cloudflareKVGet(key);
      if (data && typeof data === "object") return data;
    } catch (err) {
      console.error("Error leyendo sesión WhatsApp de Cloudflare KV:", err);
    }
  } else if (getCloudflareD1Config()) {
    try {
      const data = await cloudflareD1Get(key);
      if (data && typeof data === "object") return data;
    } catch (err) {
      console.error("Error leyendo sesión WhatsApp de Cloudflare D1:", err);
    }
  } else if (getUpstashConfig()) {
    try {
      const raw = await upstashCommand(["GET", key]);
      if (raw) return typeof raw === "string" ? JSON.parse(raw) : raw;
    } catch (err) {
      console.error("Error leyendo sesión WhatsApp de Upstash:", err);
    }
  }

  try {
    const cache = getCache({ namespace: "whatsapp-bot" });
    const data = await cache.get(key);
    if (data && typeof data === "object") return data;
  } catch {
    // Fuera de Vercel Runtime Cache
  }

  const mem = globalMemory.sessions.get(sessionId);
  if (mem && Date.now() - mem.savedAt < SESSION_TTL_SECONDS * 1000) {
    return mem.data;
  }
  return null;
}

export async function saveWhatsAppSession(sessionId, sessionData) {
  const key = `${SESSION_PREFIX}${sessionId}`;
  globalMemory.sessions.set(sessionId, { data: sessionData, savedAt: Date.now() });

  if (getCloudflareKVConfig()) {
    try {
      await cloudflareKVSet(key, sessionData, SESSION_TTL_SECONDS);
    } catch (err) {
      console.error("Error guardando sesión WhatsApp en Cloudflare KV:", err);
    }
  } else if (getCloudflareD1Config()) {
    try {
      await cloudflareD1Set(key, sessionData);
    } catch (err) {
      console.error("Error guardando sesión WhatsApp en Cloudflare D1:", err);
    }
  } else if (getUpstashConfig()) {
    try {
      await upstashCommand([
        "SET",
        key,
        JSON.stringify(sessionData),
        "EX",
        String(SESSION_TTL_SECONDS),
      ]);
    } catch (err) {
      console.error("Error guardando sesión WhatsApp en Upstash:", err);
    }
  }

  try {
    const cache = getCache({ namespace: "whatsapp-bot" });
    await cache.set(key, sessionData, {
      ttl: SESSION_TTL_SECONDS,
      tags: ["whatsapp-sessions"],
      name: "whatsapp-conversation-state",
    });
  } catch {
    // Fuera de Vercel Runtime Cache
  }
}

export async function isMessageAlreadyProcessed(messageId) {
  if (!messageId) return false;
  const key = `${PROCESSED_MSG_PREFIX}${messageId}`;

  if (globalMemory.processedMessages.has(messageId)) {
    return true;
  }
  globalMemory.processedMessages.set(messageId, Date.now());
  if (globalMemory.processedMessages.size > 500) {
    const firstKey = globalMemory.processedMessages.keys().next().value;
    globalMemory.processedMessages.delete(firstKey);
  }

  if (getCloudflareKVConfig()) {
    try {
      const exists = await cloudflareKVGet(key);
      if (exists) return true;
      await cloudflareKVSet(key, { seen: true }, 300);
    } catch {
      // Continuar
    }
  } else if (getUpstashConfig()) {
    try {
      const exists = await upstashCommand(["GET", key]);
      if (exists) return true;
      await upstashCommand(["SET", key, "1", "EX", "300"]);
    } catch {
      // Continuar
    }
  }

  return false;
}
