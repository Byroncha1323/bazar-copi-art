# BAZAR COPI ART — Papelería • Impresiones • Regalos

![Estado](https://img.shields.io/badge/Estado-Producci%C3%B3n-15803d?style=flat-square)
![Frontend](https://img.shields.io/badge/Frontend-HTML5%20%7C%20CSS3%20%7C%20JS%20ES6%2B-633d52?style=flat-square)
![Backend](https://img.shields.io/badge/Serverless-Vercel%20Node%20%3E%3D20-c5a059?style=flat-square)
![Dependencias](https://img.shields.io/badge/Dependencias-0%20Externas-2d2329?style=flat-square)

Sitio web oficial, sistema de pedidos por encargo hacia WhatsApp, **CRM administrativo interno integrado (modal Admin)** y **Webhook oficial de Meta WhatsApp Cloud API (`v21.0`)** para **Bazar Copi Art**, ubicado en **Asturias, San Juan, San José, Costa Rica**.

---

## Sistema de Diseño y Regla de Color 60-30-10

Paleta cromática extraída directamente del logotipo oficial de **Bazar Copi Art** (`logo.png`), combinada con las tipografías editoriales **Cormorant Garamond** y **Plus Jakarta Sans**:

| Proporción | Rol Visual | Variables CSS | Colores |
| :--- | :--- | :--- | :--- |
| **60% Dominante** | Fondos limpios papel / marfil | `--bg-main`, `--bg-surface` | `#FCFBF9` · `#FFFFFF` |
| **30% Secundario** | Identidad ciruela y acuarelas suaves | `--brand-plum`, `--bg-tint`, `--pastel-*` | `#633D52` · `#4B2C3D` · `#F5EFF3` |
| **10% Acento** | Dorado antiguo y acción WhatsApp | `--accent-gold`, `--whatsapp` | `#C5A059` · `#9A742E` · `#15803D` |

---

## Estructura del Proyecto

```text
bazar-copi-art/
├── index.html          # Landing principal, catálogo 1-9, calidad, asistente dual, mapa, modal Admin CRM y cookies
├── styles.css          # Sistema de diseño 60-30-10 en CSS3 puro, responsive, tablas CRM y modales
├── script.js           # Horario en vivo, filtros, bot FAQ + 5 pasos, CRM completo de 7 módulos y exportación CSV
├── privacidad.html     # Política de Privacidad y confidencialidad de archivos enviados a imprimir
├── terminos.html       # Términos y Condiciones de encargos, pagos y garantía de 48 h
├── 404.html            # Página de error 404 personalizada (noindex, follow)
├── site.webmanifest    # Manifiesto PWA instalable
├── robots.txt          # Directivas de rastreo SEO
├── sitemap.xml         # Mapa del sitio XML
├── logo.png            # Logotipo oficial de Bazar Copi Art
├── og-image.jpg        # Imagen Open Graph (1200x630)
├── package.json        # Node.js >= 20, ESM ("type": "module"), cero dependencias externas
├── vercel.json         # Cabeceras HTTP de seguridad estricta y caché de estáticos (7 días)
├── README.md           # Documentación oficial del proyecto
└── api/
    ├── whatsapp.js     # Webhook oficial de Meta WhatsApp Cloud API v21.0 + simulador web de 5 pasos
    └── admin-auth.js   # Autenticación serverless HMAC-SHA256 + timingSafeEqual + bloqueo por IP (429)
```

---

## Funcionalidades Principales

### 1. Experiencia para Clientes (`index.html`)
- **Indicador de Horario en Vivo**: Calcula automáticamente según la hora local si el local en Asturias, San Juan está *Abierto ahora* o *Cerrado ahora* (`Lun–Vie 6:30 a.m. – 4:30 p.m.`, `Sábados 9:00 a.m. – 1:00 p.m.`, `Domingos: recepción de encargos por WhatsApp`).
- **Catálogo Oficial Numerado (1 al 9) con Selección Directa**:
  1. Fotocopias B/N y Color (`B/N ₡20 · Color ₡75`)
  2. Copias de Cédula (`B/N ₡60 · Color ₡180`)
  3. Impresiones de Documentos (`B/N ₡50 · Color ₡100`)
  4. Folletos y Guías de Estudio (`₡20 por pág. · Precio especial docentes`)
  5. Emplasticado y Protección (`Desde ₡600 según tamaño`)
  6. Tarjetas de Presentación (`1 lado ₡2.000 · 2 lados ₡2.500`)
  7. Facturas y Volantes Bond (`Facturas desde ₡3.000 · 100 Volantes ₡5.000`)
  8. Artículos de Papelería y Stickers (`50 Stickers ₡2.500 · Personalizada desde ₡8.000`)
  9. Artículos de Regalo y Detalles (`Desde ₡600: Broches, Separadores, Tazas, Peluches, Bolsos`)
- **Asistente Virtual Dual (`#preguntas`)**:
  - **Modo FAQ + Contención**: Respuestas instantáneas sobre precios, horario, ubicación con Google Maps, pagos (`SINPE Móvil` y `Efectivo`), reservas del 50% en personalizados y contención empática ante reclamos.
  - **Modo Pedido Paso a Paso (5 niveles)**: Solicita y valida **1) Nombre**, **2) Teléfono**, **3) Correo**, **4) Menú interactivo 1–9** y **5) Cantidad/Detalles**, sincronizado con `POST /api/whatsapp` (con fallback offline), autollena el formulario, registra el pedido y cliente en el CRM y genera el enlace directo a `+506 6476-0290`.
- **Ubicación Interactiva (`#ubicacion`)**: Mapa embebido de Google Maps en Asturias, San Juan, San José y botón de copiado rápido de dirección.

### 2. Panel de Administración / CRM Interno (Botón `Admin` en la Barra Superior)
Modal protegido mediante autenticación en servidor (`POST /api/admin-auth`) que concentra toda la operación del negocio en **8 pestañas**:
1. **Resumen (Dashboard Ejecutivo)**: Panorama general en vivo con tarjetas financieras, barras visuales de cobranza y canales de pago (`SINPE Móvil` vs. `Efectivo`), panel de **Atención Prioritaria de Hoy** (alertas de pedidos en curso, saldos por cobrar, stock bajo y estado de equipos), accesos rápidos de 1 clic y tabla de pedidos recientes.
2. **Ventas y Pedidos**: Buscador en vivo, filtro por estado (`Pendiente`, `En Proceso`, `Listo para Retiro`, `Apartado 50%`, `Pagado`, `Entregado`, `Cancelado`), cálculo automático de total/abono/saldo en colones (`₡`), aviso por WhatsApp al cliente y alta manual.
3. **Inventario**: Las 15 líneas de productos, servicios e insumos de Bazar Copi Art con ajuste rápido `+` / `-`, alertas automáticas de *Stock Bajo* y registro de nuevos ítems.
4. **Clientes (CRM)**: Fichas con código `CA001+`, preferencias, método de pago, segmentación (`Frecuente`, `Nuevo`, `En riesgo`) y control anti-duplicados por teléfono.
5. **Máquinas**: Estado operativo, contador de páginas/usos y nivel de tóner/tinta de fotocopiadoras, impresora color, emplasticadora, guillotina y estación de caja.
6. **Control de Crisis**:
   - Playbook interactivo de comunicación ante situaciones críticas (*Video viral*, *Respuesta del asistente*, *Seguridad de datos* y *Contingencia de proveedor*).
   - **3 guiones oficiales listos para copiar** por canal (**WhatsApp**, **Correo Electrónico ≤120 palabras** y **Redes Sociales**), simulación directa en el asistente y tabla de seguimiento de casos.
7. **Satisfacción (CX)**: Registro de calificaciones post-entrega (1 a 5 estrellas) e indicador de intención de recompra.
8. **Reportes y Seguridad**: Balance financiero en vivo, estado de seguridad del servidor, plantillas listas para WhatsApp Business (*Bienvenida* y *Ausencia*) y botón **Exportar CSV** compatible con Microsoft Excel (UTF-8 BOM).

---

## Credenciales y Variables de Entorno en Vercel

Por defecto (si no se configuran variables de entorno personalizadas), el panel `Admin` conserva las credenciales del negocio:
- **Usuario:** `copiart` (también acepta `admin` o `administradora`)
- **Contraseña:** `CopiArt2026!` (también acepta `copiart2026`)

Para producción en **Vercel**, puedes configurar en *Settings → Environment Variables*:

| Variable | Descripción |
| :--- | :--- |
| `ADMIN_USER` | Usuarios permitidos separados por coma (ej. `admin,copiart`) |
| `ADMIN_PASS_SHA256` | Hash SHA-256 en minúsculas de la contraseña administrativa |
| `ADMIN_SESSION_SECRET` | Secreto para firmar tokens HMAC-SHA256 de sesión (TTL 8 horas) |
| `WHATSAPP_VERIFY_TOKEN` | Token de verificación del Webhook en Meta (por defecto `bazar_copi_art_2026`) |
| `WHATSAPP_ACCESS_TOKEN` | Token Bearer de Meta Graph API `v21.0` |
| `WHATSAPP_PHONE_NUMBER_ID` | ID del número de WhatsApp Cloud API |
| `WHATSAPP_APP_SECRET` | Secreto de la App de Meta para validar `x-hub-signature-256` |
| `OWNER_WHATSAPP_NUMBER` | Número destino para alertas de pedidos completados (`50664760290`) |
