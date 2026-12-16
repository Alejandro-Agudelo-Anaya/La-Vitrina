import { studyModules } from "./study-modules";

const auth = {
  login: "<sitio>",
  tranKey: "<digest Base64>",
  nonce: "<bytes Base64>",
  seed: "<fecha ISO 8601>",
};
const amount = { currency: "COP", total: 489900 };
const payment = {
  reference: "VIT-DEMO-01",
  description: "Apex Training Shell",
  amount,
};
const person = {
  name: "Vitrina",
  surname: "Prueba",
  documentType: "CC",
  document: "12345678",
  email: "sandbox@example.com",
  mobile: "3115551212",
};
const env = { locale: "es_CO", ipAddress: "192.0.2.1", userAgent: "Demo" };
const instrument = {
  card: { number: "<tarjeta de prueba>", expiration: "MM/AA", cvv: "***" },
};
const status = {
  status: "APPROVED",
  reason: "00",
  message: "Aprobada",
  date: "<ISO 8601>",
};
const token = { token: { token: "<token de prueba>" } };
type Examples = Record<string, unknown>;
const examples: Record<string, Examples> = {
  "cart-stock": {
    "POST /api/cart": { variantSku: "ats-m-ink", quantity: 1 },
    "PATCH /api/cart": { itemId: "<uuid>", quantity: 2 },
    "POST /api/checkout/start": {
      idempotencyKey: "<uuid v4>",
      locale: "es",
      method: "gateway",
      scenario: "approved",
      expectedTotal: 489900,
      customer: {
        firstName: person.name,
        lastName: person.surname,
        documentId: person.document,
        email: person.email,
        phone: person.mobile,
      },
      address: {
        lineOne: "Calle 1 # 2-34",
        city: "Medellín",
        stateRegion: "Antioquia",
        country: "CO",
      },
    },
  },
  "authentication-payment": { auth: auth },
  checkout: {
    "POST /api/session": {
      auth,
      ...env,
      buyer: person,
      payment,
      expiration: "<ahora + 30 min>",
      returnUrl:
        "https://vitrina.alejoanaya.dev/es/checkout/result?order=<uuid>",
      cancelUrl: "<misma URL de resultado>",
    },
    "200 · OK": {
      status: { status: "OK", reason: "PC" },
      requestId: 123,
      processUrl: "https://checkout-test.placetopay.com/<sesión>",
    },
    "POST /api/session/123": { auth },
    "200 · APPROVED": {
      requestId: 123,
      status,
      request: { payment },
      payment: [{ internalReference: 456, status, amount }],
    },
    "POST /api/session/123/cancel": { auth },
  },
  gateway: {
    "POST /gateway/information": {
      auth,
      ...env,
      payer: person,
      payment,
      instrument,
    },
    "200 · OK": {
      status: { status: "OK" },
      requireCvv2: true,
      requireOtp: false,
    },
    "POST /gateway/process": {
      auth,
      ...env,
      payer: person,
      payment,
      instrument,
      idempotenceKey: payment.reference,
      notificationURL: "https://vitrina.alejoanaya.dev/api/webhooks/placetopay",
    },
    "200 · APPROVED": {
      status,
      internalReference: 456,
      reference: payment.reference,
      amount,
    },
    "POST /gateway/query": { auth, internalReference: 456 },
    "POST /gateway/search": { auth, reference: payment.reference, amount },
  },
  notifications: {
    "WebCheckout → POST /api/webhooks/placetopay": {
      requestId: 123,
      reference: payment.reference,
      status,
      signature: "sha256:<digest>",
    },
    "Gateway → POST /api/webhooks/placetopay": {
      internalReference: 456,
      reference: payment.reference,
      status,
      signature: "<digest SHA-256>",
    },
  },
  preauthorization: {
    "POST /api/session · checkin": { type: "checkin", payment },
    "POST /api/transaction · reauthorization": {
      auth,
      internalReference: 456,
      action: "reauthorization",
      amount: { currency: "COP", total: 510000 },
    },
    "POST /api/transaction · checkout": {
      auth,
      internalReference: 457,
      action: "checkout",
      amount: { currency: "COP", total: 490000 },
    },
  },
  "subscription-recurrence": {
    "Alta · navegador → POST /api/membership/start": {
      kind: "gateway",
      consent: true,
      amount: 49900,
      currency: "COP",
      locale: "es",
    },
    "Renovación · servidor → POST /gateway/process": {
      auth,
      ...env,
      payer: person,
      payment: {
        reference: "MEM-DEMO-02",
        description: "Vitrina+",
        amount: { total: 49900, currency: "COP" },
      },
      instrument: token,
      idempotenceKey: "MEM-DEMO-02",
    },
    "Respuesta de ejemplo · segundo mes": {
      status,
      internalReference: 123456,
      reference: "MEM-DEMO-02",
      amount: { total: 49900, currency: "COP" },
    },
    "Detener los siguientes cobros · POST /api/membership/start": {
      kind: "stop",
    },
    "POST /api/session · subscription": {
      subscription: { reference: "SUB-01", description: "Vitrina+" },
    },
    "POST /api/session · subscribe": {
      payment: { ...payment, subscribe: true },
    },
    "POST /api/session · recurring": {
      payment: {
        ...payment,
        recurring: {
          periodicity: "M",
          interval: 1,
          maxPeriods: 3,
          notificationUrl: "https://example.com/notify",
        },
      },
    },
    "POST /api/collect": {
      auth,
      ...env,
      payer: person,
      payment,
      instrument: token,
    },
  },
  dispersion: {
    "payment.dispersion": [
      {
        agreementType: "MERCHANT",
        agreement: "<convenio A>",
        amount: { currency: "COP", total: 70000 },
      },
      {
        agreementType: "MERCHANT",
        agreement: "<convenio B>",
        amount: { currency: "COP", total: 30000 },
      },
    ],
  },
  partial: {
    "POST /api/session · allowPartial": {
      payment: { ...payment, allowPartial: true },
    },
    "POST /api/session · metadata": {
      metadata: { requiresConfirmation: true },
      payment,
    },
    "POST /api/transaction": {
      auth,
      action: "confirm",
      internalReference: 456,
    },
  },
  actions: {
    "POST /gateway/transaction": {
      auth,
      internalReference: 456,
      authorization: "<autorización>",
      action: "refund",
      payment: { amount: { currency: "COP", total: 20000 } },
    },
    "POST /gateway/tokenize": { auth, ...env, payer: person, instrument },
    "POST /gateway/token": { auth, instrument: token },
    "POST /api/instrument/invalidate": { auth, instrument: token },
  },
  evidence: {
    "POST /api/payments/lab": { operation: "gateway_process_pending" },
    "POST /api/payments/lab · query": {
      operation: "gateway_query",
      internalReference: 456,
    },
  },
};
const extras: Record<string, [string[], string[]]> = {
  architecture: [
    [
      "Sigue la petición en el repositorio. src/app/api/checkout/start/route.ts lee la identidad y valida con Zod. checkout-service.ts prepara la orden y llama al adaptador. payment-reconciliation-service.ts confirma el resultado. Los componentes consumen esos servicios sin conocer la clave del comercio.",
      "La sesión de cuenta usa Better Auth. El nombre de usuario se normaliza y se transforma en un correo interno. Para pagos usa el correo que el comprador suministra por separado. La cuenta conserva direcciones y pedidos. Al entrar se combinan los carritos.",
      "RLS limita el acceso directo por usuario. El servidor también debe comprobar la propiedad cuando usa el conector administrativo. El laboratorio cifra una cookie de una hora con AES-GCM y la vincula a la cuenta. Solo admite referencias de esa sesión.",
    ],
    [
      "Follow checkout/start → checkout-service → provider adapter → payment-reconciliation-service. Account identity uses Better Auth. The lab binds encrypted references to the signed-in user for one hour.",
    ],
  ],
  "cart-stock": [
    [
      "Ejemplo de concurrencia. Quedan tres unidades y hay dos reservadas. Solo una puede venderse. SELECT FOR UPDATE serializa las compras sobre la variante. El segundo comprador vuelve a evaluar la disponibilidad dentro de la transacción.",
      "La tienda almacena pesos enteros para COP. Una unidad de $489.900 viaja como total 489900. expectedTotal detecta un cambio de precio, pero el servidor calcula el valor con productos, cantidades y vigencia de Vitrina+. El navegador no decide el descuento.",
      "La reserva y las filas orders, order_items, payments y payment_events se confirman juntas. La llamada de red ocurre después del commit para evitar bloqueos largos. Un resultado incierto de process conserva la reserva mientras se consulta.",
    ],
    [
      "Available stock equals on-hand minus reserved. Row locks serialize concurrent purchases. A server-calculated COP total of 489900 means 489900 pesos. Provider calls occur after commit.",
    ],
  ],
  checkout: [
    [
      "Usa https://checkout-test.placetopay.com. Envía la referencia comercial, descripción, total, moneda, vencimiento, URL de retorno, IP y agente de usuario. La tienda añade comprador e idioma. Placetopay puede completar los datos requeridos según el medio.",
      "El usuario selecciona tarjeta o, cuando está habilitado, débito bancario PSE en la página alojada. El retorno o la cancelación abren la vista de resultado. La sesión puede continuar PENDING y tener payment en null. Guarda el enlace de resultado y usa Pagos recientes si cierras la pestaña.",
      "Para explicar los identificadores, dibuja una orden VIT-DEMO-01, una sesión 123 y dos intentos 455 y 456. El primero puede ser rechazado y el segundo aprobado dentro de esa sesión. Una sesión nueva obtiene otro requestId. No uses el primer intento para decidir el despacho.",
    ],
    [
      "The hosted page offers the enabled methods. A pending session can have null payment. Session 123 may contain attempts 455 and 456 with different outcomes. A new session has a new ID.",
    ],
  ],
  gateway: [
    [
      "La base de pruebas es https://api-test.placetopay.com/rest. En el carrito se escoge una tarjeta de prueba predefinida y el servidor construye instrument. No se solicitan datos de tarjetas reales. Un despliegue con instrumentos reales requiere evaluar el alcance PCI DSS y los controles del adquirente.",
      "information indica los requisitos del proveedor. CVV verifica el código de seguridad, OTP es de un solo uso y AVS compara datos de dirección. 3DS puede exigir autenticación del emisor. El checkout directo está limitado a las tarjetas de demostración. Si se exige OTP, detiene la operación. Para medios interactivos usa la página alojada.",
      "El UUID identifica el intento de la tienda y la referencia viaja como idempotenceKey. Si process tarda demasiado, search localiza coincidencias por referencia, moneda e importe. Solo se concilia una coincidencia inequívoca. Cuando ya existe internalReference se usa query.",
    ],
    [
      "Test instruments stay on the server. Information can request CVV, OTP, AVS or 3DS. The direct demo stops on OTP. A lost process response is recovered by a unique search match, then queried by internal reference.",
    ],
  ],
  statuses: [
    [
      "Escenario para el jurado. Un HTTP 200 puede transportar un REJECTED. Lee status.status, reason, message y date. Si el servicio confirma FAILED, conserva evidencia del fallo y libera la reserva. Un timeout por sí solo no prueba FAILED.",
      "PENDING_CONFIRMATION espera una decisión del comercio. PENDING_PROCESS espera procesamiento posterior. APPROVED_PARTIAL y PARTIAL_EXPIRED indican abonos insuficientes. En Vitrina se marca revisión y se evita tanto despachar como repetir el cobro completo.",
    ],
    [
      "HTTP 200 can contain a rejection. Timeouts are inconclusive. Confirmation, deferred processing and partial amounts need separate handling.",
    ],
  ],
  preauthorization: [
    [
      "Un hotel reserva $489.900 al ingreso. Si el huésped amplía la estadía, ajusta a $510.000. Al salir captura $490.000 con la referencia vigente. La retención limita disponibilidad, la captura concreta el cobro. No prometas cuándo verá el cliente la liberación, depende del emisor.",
      "En este sitio de prueba checkin no está habilitado. La acción se puede solicitar en el laboratorio, que conserva el mensaje del proveedor. Para completar el ciclo se requiere un comercio y un medio compatibles.",
    ],
    [
      "Hotel example. Hold COP 489900, adjust to 510000 and capture 490000. The supplied site rejects check-in.",
    ],
  ],
  "subscription-recurrence": [
    [
      "Caso de suscripción. El usuario autoriza guardar el medio. El comercio decide cuándo hacer un nuevo cobro, por ejemplo al terminar cada viaje. En recurrencia el calendario define el cobro, por ejemplo cada mes durante tres períodos. Cada cobro tiene su propio resultado.",
      "Dónde queda el token. El servidor lo cifra con AES-GCM y una clave derivada por cuenta. En membership_billing guarda el texto cifrado, la autorización, el importe y la moneda. Al detener el autopago elimina su copia del token y mantiene la fecha de acceso. La compra de prendas tiene su propio checkout.",
      "Cuándo se cobra. Al vencer el mes, la tarea del servidor o la siguiente visita con sesión comprueba el consentimiento y la tarifa. Todavía no se ha verificado un programador externo que funcione sin visitas. Si cambia el precio, hace falta otra autorización.",
      "Qué pasa si hay dos pestañas. La primera bloquea la membresía en la base de datos y registra un intento pendiente. La segunda encuentra ese intento o un período ya renovado. Cada cobro usa una referencia única. Si se pierde la respuesta, se consulta por referencia antes de cambiar el acceso.",
      "Ensayo en sandbox. En Vitrina+ elige API Gateway y acepta el autopago. Comprueba la primera factura. En «Probar una renovación» confirma otro mes y revisa la nueva fecha. Desactiva el autopago y verifica que puedes añadir Altura al carrito por $359.910. Adelantar entregas no cambia el acceso ni cobra.",
      "Diferencia para la entrevista. payment.recurring entrega el calendario a Placetopay. Es otra opción del laboratorio. Activar dos calendarios para la misma membresía podría duplicar cargos. El alta alojada puede pedir un código OTP por correo.",
    ],
    [
      "Subscription stores a payment method with consent. Recurrence schedules charges. A paid Vitrina+ period does not guarantee a reusable token or a future renewal.",
    ],
  ],
  notifications: [
    [
      "La URL receptora es /api/webhooks/placetopay. Checkout concatena requestId, estado, fecha textual exacta y secreto. Una firma prefijada sha256: usa SHA-256. La variante anterior sin prefijo usa SHA-1. Gateway concatena internalReference, estado y secreto para SHA-256.",
      "Se compara la firma, se cruza la referencia y se registra el evento con clave única. El webhook, la página de resultado y la consulta programada pueden competir. El bloqueo de payments y la condición pending impiden descontar dos veces. Un evento pendiente de procesamiento se puede volver a conciliar.",
    ],
    [
      "Validate the exact timestamp for Checkout. Gateway hashes internal reference, status and secret. A unique event key and a pending-row lock prevent double fulfillment.",
    ],
  ],
  dispersion: [
    [
      "Un marketplace vende por $100.000. El vendedor recibe $70.000 y el operador $30.000. La suma y la moneda deben coincidir con el padre. Cada convenio indica el destino. El laboratorio crea una sesión de ejemplo con el convenio predeterminado. Para liquidar a dos terceros distintos se requieren sus convenios.",
    ],
    [
      "Split COP 100000 into 70000 and 30000. Separate recipients require configured agreements. Session creation alone does not establish settlement.",
    ],
  ],
};

type Lesson = {
  id: string;
  title: { es: string; en: string };
  summary: { es: string; en: string };
  body: { es: string[]; en: string[] };
  tags: string[];
};
function lesson(
  id: string,
  title: string,
  en: string,
  summary: string,
  translation: string,
  ...body: string[]
): Lesson {
  return {
    id,
    title: { es: title, en },
    summary: { es: summary, en: translation },
    body: { es: body, en: [translation] },
    tags: [id],
  };
}
const presentation = lesson(
  "demo",
  "Guion de sustentación",
  "Presentation",
  "En siete minutos muestra una compra, un fallo recuperable y la evidencia del servidor.",
  "Present the store, run both test methods and explain reconciliation.",
  "Minuto 1 · Presenta el problema. «Un comprador puede cerrar la pestaña, repetir el botón o recibir una respuesta tardía. Mi tienda conserva el pedido y verifica el pago antes de despachar». Señala las dos rutas del diagrama.",
  "Minutos 2 y 3 · Abre la tienda, elige una talla y entra al carrito. Compara el total con la orden. Elige WebCheckout, identifica el dominio de pruebas y vuelve al comercio. Distingue requestId de la referencia VIT.",
  "Minutos 4 y 5 · Repite con API Gateway. Usa primero el escenario rechazado y luego el aprobado. Para ver un pendiente transitorio, ejecuta el escenario pendiente en el laboratorio y consulta su internalReference. El simulador del proveedor puede resolverlo antes de que vuelvas al pedido.",
  "Minuto 6 · Explica la firma con los campos del ejemplo, la consulta independiente y el bloqueo de la fila. Abre Pagos recientes. En una cuenta, muestra Pedidos y avanza la simulación de entrega.",
  "Minuto 7 · Expón el caso 102 y cierra con los límites. Distingue crear una sesión, lograr una autorización y completar una captura. Una respuesta OK de creación solo habilita el siguiente paso.",
);
const additional = [
  lesson(
    "partial",
    "Pagos parciales y confirmación",
    "Partial payments and confirmation",
    "Una sesión puede recibir varios abonos. La confirmación delega al comercio la decisión final.",
    "Partial payments combine amounts. Confirmation lets the merchant approve or cancel a held transaction.",
    "Para un total de $489.900, un abono de $200.000 deja un saldo de $289.900. Guarda los intentos y consulta el estado de la sesión. Solo la cobertura total verificada habilita el despacho. No envíes impuestos en una sesión parcial.",
    "Para confirmación, metadata.requiresConfirmation solicita el flujo. Consulta la sesión PENDING y verifica que la transacción está PENDING_CONFIRMATION. Usa confirm si se cumplen las condiciones o cancel si no. Consulta de nuevo antes de entregar.",
    "El comercio de esta demostración respondió metadata_not_valid al crear una sesión de confirmación. En Gateway la petición de prueba devolvió APPROVED directamente. Ninguna de esas respuestas demuestra una confirmación manual.",
  ),
  lesson(
    "actions",
    "Acciones y ciclo del token",
    "Transaction actions and token lifecycle",
    "Prueba los servicios autenticados desde Cuenta → Laboratorio de pagos.",
    "Use the authenticated lab to tokenize, query, charge and invalidate. Actions depend on the original transaction and provider.",
    "Empieza por information. Ejecuta Tokenizar tarjeta de prueba y luego Consultar token. Usa Pagar con token o Cobrar con token para probar Gateway o Checkout. Invalida al terminar. El laboratorio usa el último token cifrado y no pide copiarlo desde el JSON.",
    "Para revisar un cobro, ejecuta un pago y conserva internalReference, authorization y reference. Query consulta un intento, search busca por referencia y monto. El laboratorio usa $100.000 COP. Las acciones solo admiten referencias obtenidas por esa cuenta y navegador durante la sesión de prueba.",
    "Reverse solicita reversión, void anulación y refund devolución total o parcial según proveedor y fase de liquidación. Process continúa una operación diferida. Reauthorization ajusta la retención y checkout captura. Verifica el estado resultante antes de informar al comprador. Un rechazo de la acción no revierte el pago original.",
    "La ruta Gateway /invalidate devolvió 404 en este entorno. Ante ese código el adaptador usa /api/instrument/invalidate del mismo sandbox. Se verificó la respuesta OK. Saldo e intereses devolvieron servicio no requerido para el proveedor de prueba.",
  ),
  lesson(
    "evidence",
    "Evidencias y resultados",
    "Evidence and results",
    "Pruebas del 15 de diciembre de 2026 con instrumentos de sandbox. Los identificadores de este apartado corresponden a respuestas reales.",
    "Sandbox records from December 15, 2026. WebCheckout 3985913 approved. Gateway 1600035593 approved, 1600035594 rejected and 1600035595 pending then approved.",
    "WebCheckout · Sesión 3985913, pedido VIT-02ADBEA6ED3849F1A4, Apex Training Shell, $489.900 COP. El proveedor mostró Transacción Aprobada. Volver al comercio presentó Pago confirmado. En la sesión 3985912 se verificó la cancelación y el carrito conservó la línea.",
    "Gateway · $699.900 COP por intento. 1600035593 devolvió APPROVED, razón 00. 1600035594 devolvió REJECTED, razón 05. 1600035595 devolvió PENDING, razón ?-, y después APPROVED al consultar. El estado inicial es evidencia histórica, no una promesa de que seguirá pendiente.",
    "Carrito en vista previa · 1600035616 fue rechazado. Repetir el UUID devolvió replayed true y mantuvo un artículo. 1600035617 quedó aprobado y el carrito quedó vacío. En el dominio público 1600035626 permitió repetir la comprobación del rechazo.",
    "Sesiones creadas y canceladas sin pago · 3985903 parcial, 3985904 recurrencia, 3985905 suscripción y 3985906 dispersión. El cobro con token por Gateway 1600035622 y collect 3985911 fueron aprobados. No se infiere que una suscripción haya ejecutado renovaciones.",
    "Para reproducirlo, abre las herramientas del navegador en Red y filtra /api/checkout/start o /api/payments/lab. Compara la referencia de la respuesta con el resultado y consulta en el laboratorio. El navegador solo muestra la solicitud a Vitrina. El adaptador construye auth y el instrumento en el servidor.",
  ),
  lesson(
    "case-102",
    "Caso 1 · Autenticación fallida 102",
    "Case 1 · Authentication failed 102",
    "Desde ayer no se generan transacciones y el comercio considera cancelar. El código 102 indica que el digest de tranKey no coincide.",
    "Treat this as a service interruption. Check digest construction and recent key changes. Share a timed update without requesting credentials.",
    "Gestión · Asumo la coordinación del incidente. Confirmo última transacción exitosa, hora, zona, canales, despliegues y porcentaje afectado. Comparo ambientes y rotaciones sin intercambiar llaves. Reproduzco con un nonce nuevo y verifico concatenación binaria, codificación, algoritmo y ausencia de espacios. El 101 corresponde al login y el 103 a la antigüedad del seed.",
    "Recuperación · Si una versión introdujo el fallo, coordino restaurar la configuración válida. Verifico primero una solicitud controlada y después la recuperación del tráfico. Antes de repetir cobros inciertos consulto sus referencias. Entrego causa y medidas preventivas.",
    "Respuesta · «Entiendo el impacto de no poder cobrar desde ayer. Voy a coordinar la recuperación y mantenerle informado. ¿Puede compartir la hora y referencia de un intento fallido y del último exitoso, sin credenciales ni tarjetas? Revisaremos la firma junto con su equipo técnico y en quince minutos le comunicaré los avances, aunque la investigación continúe».",
  ),
  lesson(
    "claro",
    "Caso 2 · CLARO desde las 7 a. m.",
    "Case 2 · Malformed authentication",
    "Autenticación mal formada apunta primero a la estructura de la petición. Compara la última solicitud válida con la primera fallida.",
    "Compare sanitized requests before and after 7 a.m. Verify JSON structure, headers, serialization and deployment changes.",
    "Gestión · Abro un canal de incidente con integración y operaciones. Separo canales afectados y cuantifico el tráfico desde las 07:00 con zona horaria. Reviso Content-Type application/json, objeto auth, mayúsculas exactas de tranKey, login, nonce y seed, valores vacíos y doble serialización. Verifico si el proxy o una nueva versión alteró el cuerpo.",
    "Recuperación · Contrasto el JSON recibido con el emitido, ambos con secretos ocultos. Valido una solicitud mínima. Si la causa es un cambio reciente, coordino reversión y vigilancia de errores por canal.",
    "Respuesta · «Equipo CLARO, tenemos registrada la interrupción desde las 7 a. m. y comprendemos su impacto en los usuarios. Estoy coordinando la revisión del formato de autenticación. Necesitamos una referencia, hora con zona y el esquema de la solicitud sin valores sensibles. En quince minutos les informaré qué canales están afectados y el siguiente paso».",
  ),
  lesson(
    "sunshine",
    "Caso 3 · Sunshine necesita otra explicación",
    "Case 3 · Sunshine needs a new explanation",
    "Cambia la forma de enseñar y comprueba lo que el cliente ya puede hacer.",
    "Demonstrate one order with a diagram, then let the customer run a second one and explain the outcome.",
    "Gestión · Pregunto en qué pantalla pierde el hilo y si su dificultad es técnica o de negocio. Uso un solo pedido, tres actores y una demostración compartida. El cliente crea la segunda sesión y explica qué significa PENDING. Registro los pasos, responsables y criterio de éxito.",
    "Respuesta · «Gracias por decirme dónde se está complicando. Le propongo recorrer una compra juntos. Yo haré la primera y usted guiará la segunda con el diagrama. Al terminar tendremos una referencia verificada y una guía breve para que su equipo pueda repetirlo. ¿En qué paso le gustaría empezar?»",
  ),
  lesson(
    "sunshine-escalation",
    "Caso 4 · Sunshine y riesgo de cancelación",
    "Case 4 · Escalation at Sunshine",
    "Reconoce el impacto, mantén límites respetuosos y ofrece un plan con responsables.",
    "Recognize frustration, set respectful boundaries and arrange a joint recovery plan with a technical lead.",
    "Gestión · Escucho sin discutir ni atribuir culpas. Confirmo el bloqueo y el resultado esperado. Si continúan las agresiones, pauso la conversación y propongo retomarla con un líder. Escalo el riesgo al responsable comercial y al líder técnico sin prometer compensaciones. Envío minuta con responsables, fechas y prueba de aceptación.",
    "Respuesta · «Lamento que estas sesiones no le hayan permitido avanzar. Quiero resolver el bloqueo y necesito que mantengamos una conversación respetuosa. Propongo reunirnos hoy con el líder técnico para completar juntos una transacción. Al terminar le enviaré los acuerdos, quién responde por cada punto y cuándo revisaremos el resultado. Seguiré a cargo del seguimiento».",
  ),
  lesson(
    "defense",
    "Preguntas para ensayar",
    "Rehearsal questions",
    "Intenta responder en voz alta antes de leer cada explicación.",
    "Rehearse duplicate events, lost responses, inventory consistency and production readiness.",
    "¿Qué pasa si llega dos veces la notificación? El índice único reduce duplicados y la fila del pago se bloquea. Tras la primera aprobación el segundo proceso encuentra un estado terminal y no crea otra entrega.",
    "¿Y si se cierra el navegador? La URL de retorno es opcional para conocer el resultado. La notificación y la consulta de Pagos recientes permiten recuperar el estado. El endpoint del job también revisa pagos pendientes. No se verificó un disparador periódico externo.",
    "¿Cómo detectas manipulación del precio? El cliente propone un total para detectar cambios. El servidor calcula el importe usando las variantes vigentes y valida el monto que regresa del proveedor. Si no coincide, se detiene la entrega.",
    "¿Qué mejorarías para operar con dinero real? Revisaría el alcance PCI, permisos de medios, cifrado y rotación de secretos, trazas sin datos personales, colas para notificaciones y alertas de pagos antiguos. Conciliaría movimientos contra liquidaciones antes de habilitar reembolsos reales.",
  ),
];
export const guide: Lesson[] = [
  presentation,
  ...studyModules.flatMap((m) => (m.id === "client-cases" ? [] : [m])),
  ...additional,
].map((m) => ({
  ...m,
  body: {
    es: [...m.body.es, ...(extras[m.id]?.[0] ?? [])],
    en: [
      ...m.body.en.filter((p) => p !== m.summary.en),
      ...(extras[m.id]?.[1] ?? []),
    ],
  },
}));
export function payloads(id: string) {
  return Object.entries(examples[id] ?? {}).map(([label, value]) => ({
    label,
    json: JSON.stringify(value, null, 2),
  }));
}
export function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
export function searchGuide(query: string) {
  const terms = normalize(query.trim()).split(/\s+/);
  return guide.filter((m) => {
    const text = normalize(JSON.stringify([m, payloads(m.id)]));
    return terms.every((term) => text.includes(term));
  });
}
