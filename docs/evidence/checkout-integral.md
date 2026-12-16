# Pruebas de integración · 15 de diciembre de 2026

Dominio público con servicios Placetopay de prueba. Todas las pruebas usan instrumentos de sandbox. Los ejemplos de /explination son abreviados y ficticios. Los identificadores de esta tabla se obtuvieron en las ejecuciones indicadas.

| Entorno | Solicitud y condición | Resultado observado |
|---|---|---|
| Tienda pública, navegador móvil 375 px | Apex Training Shell, COP 489900, POST /api/checkout/start con method webcheckout, sesión 3985913 | Pago alojado aprobado. Volver al comercio mostró Pago confirmado y VIT-02ADBEA6ED3849F1A4 |
| Tienda pública | POST /api/session/3985912/cancel, retorno y consulta | Pago no aprobado, una línea conservada |
| Tienda pública | Gateway, escenario rejected, 1600035626 | Pago no aprobado. Mismo idempotencyKey devolvió replayed true |
| Vista previa | Gateway, 1600035616 y 1600035617 | Rechazo con una línea y aprobación con cero líneas, respectivamente |
| Vista previa | Gateway, escenario pending, 1600035618 | Ya estaba aprobado al consultar el resultado |
| Gateway directo | POST /gateway/process por COP 699900, referencia VIT-9AFAA161B34E223CDC | 1600035593 APPROVED 00 confirmado por query |
| Gateway directo | Mismo monto, VIT-A6E4777A6D6E972576 | 1600035594 REJECTED 05 confirmado por query |
| Gateway directo | Mismo monto, VIT-C4C2833BA3D09EE251 | 1600035595 PENDING ?- y luego APPROVED 00 al consultar de nuevo |
| Laboratorio | tokenize → token → process y /api/collect | Consulta OK, aprobaciones 1600035622 y 3985911 |
| Vista previa autenticada | Registro, login, perfil, salto de un día, tokenización, consulta, invalidación | Operaciones correctas. La ruta /rest/invalidate respondió 404 y la alternativa /api/instrument/invalidate respondió OK |
| Checkout directo | Sesiones 3985903 parcial, 3985904 recurrente, 3985905 suscripción, 3985906 dispersión | Creación OK y cancelación OK, sin captura ni pagos posteriores |
| Vista previa autenticada | Sesión parcial, consulta, cancelación | OK → PENDING → OK |
| Vista previa autenticada | Vitrina+ por Web Checkout | Sesiones con y sin subscribe por $49.900 COP. Las dos se verificaron y cancelaron. Queda sin comprobar el código por correo del medio alojado. |
| Vista previa autenticada | Vitrina+ por Gateway | Alta con token aprobada. La primera renovación sumó una segunda factura. Repetir el mismo período devolvió HTTP 409. Adelantar el simulador 90 días no cambió los cobros. |
| Vista previa autenticada | Vencimiento controlado en cuenta de QA | Se ajustó solo la fecha de esa cuenta. Dos comprobaciones concurrentes produjeron una sola renovación. Se verificaron tres facturas en total y se eliminó la autorización de prueba. No se ha verificado un programador externo sin visitas. |
| Vista previa autenticada | Altura Jersey | Cliente sin plan bloqueado. Con el período pagado y el autopago desactivado se compró la talla S por $359.910 COP. Se confirmó la compra y el carrito quedó vacío. |

## Reproducción

1. Agregar una variante disponible desde la tienda. En Red buscar POST /api/cart. Verificar que solo se envían SKU y cantidad.
2. En el carrito abrir pago y escoger WebCheckout, parcial o Gateway. Usar datos ficticios. En Gateway el servidor selecciona una de tres tarjetas de prueba. El cliente solo envía el nombre del escenario.
3. En Red comprobar POST /api/checkout/start y abrir el resultado. Volver a Pagos recientes. Un rechazo conserva el carrito. Al aprobar, actualizar la página no debe descontar de nuevo.
4. Desde Cuenta abrir el laboratorio. Ejecutar los tres escenarios y consultar la referencia interna devuelta. Un pendiente puede resolverse inmediatamente. Guardar la respuesta inicial antes de consultar.
5. Para reproducir la tokenización, ejecutar Tokenizar, Consultar y finalmente Invalidar en el mismo navegador y cuenta dentro de una hora. No compartir cookies, cabeceras de autenticación ni la URL de proceso.

## Capacidades que dependen del comercio

Checkout rechazó checkin por falta de medios asociados y la confirmación con metadata_not_valid. Gateway rechazó checkin. La prueba de Gateway con requiresConfirmation se aprobó directamente, sin fase manual. Intereses y saldo respondieron servicio no requerido. La dispersión de prueba usa el convenio predeterminado, sin transferir a terceros. El laboratorio conserva la respuesta del proveedor.

## Ubicación de la integración

- src/infrastructure/payments/placetopay-contract.ts genera auth con nonce crudo, fecha ISO y secreto.
- src/infrastructure/payments/placetopay-client.ts realiza los POST sin caché.
- src/infrastructure/payments/gateway-order.ts controla el host de pruebas, las tarjetas, la consulta y la recuperación por referencia.
- src/features/checkout/services/checkout-service.ts calcula el monto, crea la orden y reserva stock.
- src/features/checkout/services/payment-reconciliation-service.ts valida la respuesta y bloquea el pago antes de aplicar sus efectos.
- src/app/api/webhooks/placetopay/route.ts recibe ambos tipos de firma y cruza referencias.
- src/infrastructure/payments/placetopay-operations.ts y lab-context.ts gestionan escenarios autenticados y el contexto cifrado del laboratorio.

[Checkout](https://docs.placetopay.dev/checkout/create-session) · [Gateway](https://docs.placetopay.dev/gateway/transaction-flow) · [Autenticación](https://docs.placetopay.dev/checkout/authentication)
