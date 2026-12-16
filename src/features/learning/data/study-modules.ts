export type StudyModule = {
  id: string;
  number: string;
  title: { es: string; en: string };
  summary: { es: string; en: string };
  body: { es: string[]; en: string[] };
  tags: string[];
};

export const studyModules: StudyModule[] = [
  {
    id: "architecture",
    number: "01",
    title: {
      es: "Arquitectura y organización",
      en: "Architecture and organization",
    },
    summary: {
      es: "Next.js, Amplify Gen 3, PostgreSQL, Drizzle, Zod y una capa de servicios por feature.",
      en: "Next.js, Amplify Gen 3, PostgreSQL, Drizzle, Zod, and feature-owned service layers.",
    },
    body: {
      es: [
        "App Router y Server Components presentan datos; Client Components solo coordinan interacción.",
        "Las funciones se agrupan por dominio. La infraestructura comparte el esquema Drizzle y el conector de PostgreSQL.",
        "Amplify Gen 3 aporta PostgreSQL 17, Better Auth, Data API, hosting, entornos y RLS. Drizzle consulta el conector administrado; las migraciones SQL siguen siendo la única fuente del esquema.",
      ],
      en: [
        "App Router and Server Components present data; Client Components coordinate user interaction.",
        "Each feature owns its domain, UI, services, and schemas. Features do not import one another's private tables.",
        "Amplify Gen 3 supplies PostgreSQL 17, Better Auth, Data API, hosting, environments, and RLS. Drizzle uses its managed connector; SQL migrations remain the schema source of truth.",
      ],
    },
    tags: [
      "nextjs",
      "amplify",
      "drizzle",
      "zod",
      "postgresql",
      "rls",
      "service layer",
    ],
  },
  {
    id: "cart-stock",
    number: "02",
    title: { es: "Carrito e inventario", en: "Cart and inventory" },
    summary: {
      es: "Carrito guest persistente, stock recalculado en servidor y reserva atómica al pagar.",
      en: "Persistent guest cart, server-side stock validation, and atomic reservation at checkout.",
    },
    body: {
      es: [
        "El navegador conserva un handle opaco httpOnly. En PostgreSQL solo se guarda su hash.",
        "La API no acepta precio ni inventario del cliente: vuelve a consultar variante, stock y precio al agregar, actualizar y pagar.",
        "Durante checkout se bloquean variantes, se crea orden/pago y se incrementa stock_reserved. Un fallo antes de iniciar el pago libera la reserva. Una respuesta incierta de Gateway requiere consultar.",
      ],
      en: [
        "The browser keeps an opaque httpOnly handle. PostgreSQL stores only its hash.",
        "The API never accepts client prices or stock: it reloads variant, availability, and price for add, update, and checkout operations.",
        "Checkout locks variants, creates the order/payment, and increments stock_reserved. A lost process response requires verification.",
      ],
    },
    tags: ["guest cart", "inventory", "stock", "idempotency", "cookie"],
  },
  {
    id: "checkout",
    number: "03",
    title: {
      es: "WebCheckout y ciclo de pago",
      en: "WebCheckout and payment lifecycle",
    },
    summary: {
      es: "Crear sesión, redirigir, notificar, consultar estado y cumplir solo después de verificación.",
      en: "Create session, redirect, notify, query status, and fulfill only after verification.",
    },
    body: {
      es: [
        "El servidor crea POST /api/session con auth WSSE, referencia, monto, vencimiento, returnUrl y datos del pagador.",
        "Placetopay responde requestId + processUrl. El comercio persiste ambos con la orden y redirige al usuario.",
        "returnUrl no confirma dinero. Se consulta /api/session/{requestId} y se verifica la notificación. Solo APPROVED consolida stock y crea entrega.",
      ],
      en: [
        "The server creates POST /api/session with WSSE auth, reference, amount, expiration, returnUrl, and payer data.",
        "Placetopay returns requestId + processUrl. The merchant persists both against the order and redirects.",
        "returnUrl is not payment proof. The server queries /api/session/{requestId} and verifies notifications. Only APPROVED finalizes stock and creates delivery.",
      ],
    },
    tags: [
      "webcheckout",
      "requestId",
      "processUrl",
      "redirect",
      "notification",
    ],
  },
  {
    id: "authentication-payment",
    number: "04",
    title: {
      es: "Autenticación y RequestId",
      en: "Authentication and RequestId",
    },
    summary: {
      es: "Auth WSSE por petición y RequestId como identificador estable de sesión.",
      en: "Per-request WSSE auth and RequestId as the stable session identifier.",
    },
    body: {
      es: [
        "tranKey = Base64(SHA-256(nonce crudo + seed ISO 8601 + secretKey)); el nonce se envía codificado en Base64.",
        "RequestId identifica una sesión, no una orden ni una transacción interna. Puede repetirse en consultas, notificaciones y varios intentos dentro de la misma sesión.",
        "El seed debe estar dentro de cinco minutos. Error 102 apunta al hash; autenticación mal formada suele indicar auth/body/Content-Type incorrectos.",
      ],
      en: [
        "tranKey = Base64(SHA-256(raw nonce + ISO 8601 seed + secretKey)); the nonce field carries Base64.",
        "RequestId identifies a session, not a merchant order or internal transaction. It recurs across queries, notifications, and retries within the same session.",
        "The seed must be within five minutes. Error 102 points to the digest; malformed authentication often means an incorrect auth/body/Content-Type structure.",
      ],
    },
    tags: ["auth", "tranKey", "requestId", "102", "nonce", "seed"],
  },
  {
    id: "statuses",
    number: "05",
    title: { es: "Estados transaccionales", en: "Transaction states" },
    summary: {
      es: "PENDING no es rechazo; APPROVED no se infiere desde el navegador; FAILED exige reconciliar.",
      en: "PENDING is not rejection; APPROVED is not inferred from the browser; FAILED requires reconciliation.",
    },
    body: {
      es: [
        "APPROVED: autorización exitosa. REJECTED: declinada/cancelada. PENDING: resultado aún no final. FAILED: fallo de procesamiento o sistema.",
        "Sesiones Checkout agregan estados como APPROVED_PARTIAL/PARTIAL_EXPIRED. Flujos de confirmación usan PENDING_CONFIRMATION y dispersión puede usar PENDING_PROCESS.",
        "OK en una respuesta describe la solicitud, no la aprobación. Siempre se conserva reason/message junto al estado.",
      ],
      en: [
        "APPROVED: authorized. REJECTED: declined/cancelled. PENDING: unresolved. FAILED: processing/system failure.",
        "Checkout sessions add APPROVED_PARTIAL/PARTIAL_EXPIRED. Confirmation can use PENDING_CONFIRMATION and dispersion can use PENDING_PROCESS.",
        "An OK request status is not payment approval. Raw reason/message is retained with every state.",
      ],
    },
    tags: ["APPROVED", "REJECTED", "PENDING", "FAILED", "states"],
  },
  {
    id: "preauthorization",
    number: "06",
    title: { es: "Preautorización", en: "Pre-authorization" },
    summary: {
      es: "Check-in reserva, reautorización ajusta y checkout captura o libera.",
      en: "Check-in reserves, re-authorization adjusts, and checkout captures or releases.",
    },
    body: {
      es: [
        "Sirve cuando el monto final varía, por ejemplo hotel o alquiler. Check-in retiene fondos sin cobrar.",
        "Reautorización puede ajustar el monto manteniendo referencia y moneda. Checkout captura el monto final o usa cero para liberar.",
        "No se combina con pagos mixtos o dispersos; el comercio debe guardar internalReference/authorization del paso previo.",
      ],
      en: [
        "It fits variable final amounts such as hotels or rentals. Check-in reserves without charging.",
        "Re-authorization adjusts while preserving reference/currency. Checkout captures the final amount or releases with zero.",
        "It is not combined with mixed/dispersed payments; persist internalReference/authorization from the previous step.",
      ],
    },
    tags: ["preauthorization", "checkin", "reauthorization", "checkout"],
  },
  {
    id: "subscription-recurrence",
    number: "07",
    title: {
      es: "Suscripción y recurrencia",
      en: "Subscription and recurrence",
    },
    summary: {
      es: "La suscripción tokeniza un medio; la recurrencia programa y ejecuta cobros.",
      en: "A subscription tokenizes an instrument; recurrence schedules and executes charges.",
    },
    body: {
      es: [
        "Suscripción/tokenización guarda un medio con consentimiento. El token permite cobros futuros sin recibir nuevamente la tarjeta.",
        "Recurrencia define periodicidad, intervalo y fechas para que Placetopay ejecute cobros automáticos.",
        "En Vitrina+ la tienda controla el calendario. Con Gateway se consulta information y se tokeniza la Visa ficticia. Con Web Checkout, subscribe se incluye solo si el cliente autoriza el autopago. Si el pago se aprueba sin token se otorga únicamente el mes pagado.",
      ],
      en: [
        "Subscription/tokenization stores an instrument with consent. The token enables future charges without re-collecting card data.",
        "Recurrence defines periodicity, interval, and dates for automatic Placetopay charges.",
        "Vitrina+ owns the renewal schedule. Gateway tokenizes a test Visa. Hosted Checkout requests a token with consent. A verified approval grants a month, even when there is no reusable token. Simulated delivery time cannot extend access.",
      ],
    },
    tags: ["subscription", "recurrence", "token", "membership", "Vitrina+"],
  },
  {
    id: "gateway",
    number: "08",
    title: {
      es: "API Gateway vs WebCheckout",
      en: "API Gateway vs WebCheckout",
    },
    summary: {
      es: "Checkout aloja captura sensible; Gateway da control directo y exige obligaciones PCI mayores.",
      en: "Checkout hosts sensitive capture; Gateway gives direct control and adds stronger PCI obligations.",
    },
    body: {
      es: [
        "WebCheckout redirige al usuario a una interfaz segura de Placetopay. Es la ruta recomendada para pago básico.",
        "Gateway captura/transporta datos sensibles desde el comercio y permite UI propia, sistemas IVR, cobro directo y flujos condicionados por provider.",
        "Gateway usa information antes de process para resolver CVV/OTP/AVS/crédito/interés/balance/banco/redirección. search recupera timeouts; query usa internalReference.",
      ],
      en: [
        "WebCheckout redirects users to Placetopay's hosted UI. It is the recommended basic path.",
        "Gateway captures/transports sensitive data through the merchant for proprietary UI, IVR, direct charge, and provider-specific conditional flows.",
        "Gateway uses information before process to resolve CVV/OTP/AVS/credit/interest/balance/bank/redirection. search recovers timeouts; query uses internalReference.",
      ],
    },
    tags: [
      "gateway",
      "webcheckout",
      "PCI",
      "information",
      "process",
      "query",
      "search",
    ],
  },
  {
    id: "dispersion",
    number: "09",
    title: { es: "Dispersión", en: "Dispersion" },
    summary: {
      es: "Divide un pago entre convenios/sitios, manteniendo suma y moneda consistentes.",
      en: "Splits one payment among agreements/sites while preserving amount and currency consistency.",
    },
    body: {
      es: [
        "Una transacción padre contiene hijos por destino. Las partes pueden usar proveedores distintos.",
        "El total dispersado debe coincidir con el total y la moneda debe ser igual en todas las partes.",
        "Un hijo pendiente bloquea los siguientes; un fallo puede cancelar pendientes. No se combina con parcial o preautorización en Checkout.",
      ],
      en: [
        "A parent transaction contains destination children that may use different providers.",
        "Split totals must equal the payment total and currencies must match.",
        "A pending child blocks later operations; failure can reject pending children. Checkout dispersion cannot be combined with partial payment or pre-authorization.",
      ],
    },
    tags: ["dispersion", "split", "merchant", "airline", "agreement"],
  },
  {
    id: "notifications",
    number: "10",
    title: { es: "Notificaciones", en: "Notifications" },
    summary: {
      es: "Webhook asíncrono autenticado, idempotente y con consulta autoritativa complementaria.",
      en: "Authenticated, idempotent asynchronous webhook with authoritative follow-up queries.",
    },
    body: {
      es: [
        "Checkout notifica status, requestId, reference y signature. El comercio valida SHA-256(requestId + status.status + status.date + secretKey).",
        "Gateway usa internalReference/reference y su propia fórmula de firma. Vitrina registra el evento y consulta el pago en el servidor.",
        "Checkout no reintenta el webhook. Por eso el comercio debe consultar al retornar y diseñar procesamiento idempotente por firma/event key.",
      ],
      en: [
        "Checkout sends status, requestId, reference, and signature. Validate SHA-256(requestId + status.status + status.date + secretKey).",
        "Gateway uses internalReference/reference and its own signature formula. Acknowledge with 2xx quickly and move heavy work to a job.",
        "Checkout does not retry webhooks, so the merchant also queries on return and stores an idempotent event key.",
      ],
    },
    tags: ["webhook", "notification", "signature", "idempotency"],
  },
  {
    id: "client-cases",
    number: "11",
    title: {
      es: "Casos del analista de implementación",
      en: "Implementation analyst scenarios",
    },
    summary: {
      es: "Triage, empatía, comunicación con hora de actualización y nunca prometer causa sin evidencia.",
      en: "Triage, empathy, timed updates, and no root-cause claim without evidence.",
    },
    body: {
      es: [
        "102: incidente prioritario; revisar login/ambiente, nonce crudo, seed, hash SHA-256, secreto y reloj. Responder con impacto reconocido, evidencia requerida y próxima actualización.",
        "Autenticación mal formada: revisar login/tranKey/nonce/seed, Content-Type JSON, endpoint, despliegues y cambios de secreto. Pedir referencias/timestamps/payload redactado.",
        "Sunshine confundido: cambiar método de explicación; un diagrama, ejemplo concreto, teach-back y responsables. Sunshine agresivo: reconocer impacto, no replicar tono, elevar al líder, fijar límites respetuosos y plan escrito con fechas.",
      ],
      en: [
        "102: high-priority incident; verify login/environment, raw nonce, seed, SHA-256 digest, secret, and clock. Acknowledge impact, request evidence, and provide a timed update.",
        "Malformed authentication: inspect login/tranKey/nonce/seed, JSON Content-Type, endpoint, deployments, and secret rotation. Request references, timestamps, and redacted payloads.",
        "Confused Sunshine: change teaching method with a diagram, concrete example, teach-back, and owners. Abusive Sunshine: acknowledge impact, do not mirror tone, set respectful boundaries, involve the lead, and commit to a dated written plan.",
      ],
    },
    tags: ["incident", "102", "CLARO", "Sunshine", "client response"],
  },
  {
    id: "simulation",
    number: "12",
    title: {
      es: "Tracking y tiempo simulado",
      en: "Tracking and simulated time",
    },
    summary: {
      es: "Reloj x1/x2, estado determinista, eventos auditables y wallet idempotente por fallo.",
      en: "x1/x2 clock, deterministic state, auditable events, and idempotent failure wallet credit.",
    },
    body: {
      es: [
        "x1 avanza un día simulado por minuto real y x2 dos; los saltos son transaccionales y tienen máximo de 365 días.",
        "Cada transición usa seed persistida y añade delivery_event. Una probabilidad baja crea delay o failure; delivered/failed son terminales.",
        "El primer fallo acredita wallet_entries con unique key delivery-refund:{id}; reintentos no duplican saldo. El tiempo de Vitrina no altera el reloj Placetopay.",
      ],
      en: [
        "x1 advances one simulated day per real minute and x2 advances two; jumps are transactional and capped at 365 days.",
        "Each transition uses a persisted seed and appends a delivery event. Low probability creates delay/failure; delivered/failed are terminal.",
        "The first failure creates one wallet entry under delivery-refund:{id}; replay cannot duplicate credit. Vitrina time never changes Placetopay time.",
      ],
    },
    tags: ["tracking", "simulation", "x1", "x2", "wallet", "cron"],
  },
];
