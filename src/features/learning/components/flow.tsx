"use client";
import { useState } from "react";
import type { AppLocale } from "@/i18n/routing";

type Step = [number, number, string, string];
const start: Step[] = [
  [
    0,
    1,
    "Elige talla y confirma los datos de entrega",
    "Select size and confirm delivery",
  ],
  [
    1,
    1,
    "Recalcula el precio, bloquea el inventario y crea la orden",
    "Reprice, lock inventory and create order",
  ],
];
const web: Step[] = [
  [
    1,
    2,
    "POST /api/session · referencia, valor y retorno",
    "POST /api/session · reference, amount and return URL",
  ],
  [2, 1, "Devuelve requestId y processUrl", "Return requestId and processUrl"],
  [1, 0, "Redirige a la página de pago", "Redirect to hosted payment"],
  [
    0,
    2,
    "Elige medio de pago y autoriza",
    "Select payment method and authorize",
  ],
  [2, 0, "Regresa por returnUrl", "Return via returnUrl"],
  [0, 1, "Abre el resultado del pedido", "Open order result"],
  [
    2,
    1,
    "Notificación firmada, independiente del retorno",
    "Signed notification, independent of return",
  ],
  [1, 2, "Consulta /api/session/{requestId}", "Query /api/session/{requestId}"],
];
const gateway: Step[] = [
  [0, 1, "Selecciona un escenario de prueba", "Select a test scenario"],
  [
    1,
    2,
    "POST /gateway/information · instrumento de prueba",
    "POST /gateway/information · test instrument",
  ],
  [
    2,
    1,
    "Informa condiciones del medio y requisitos",
    "Return payment requirements",
  ],
  [
    1,
    2,
    "POST /gateway/process · idempotenceKey",
    "POST /gateway/process · idempotenceKey",
  ],
  [
    2,
    1,
    "Estado e internalReference, si hubo respuesta",
    "Status and internalReference if available",
  ],
  [
    1,
    2,
    "Sin respuesta, /gateway/search por referencia y monto",
    "On timeout, /gateway/search by reference and amount",
  ],
  [
    2,
    1,
    "Notificación firmada si se recibe",
    "Signed notification if delivered",
  ],
  [
    1,
    2,
    "POST /gateway/query · internalReference",
    "POST /gateway/query · internalReference",
  ],
];
const branches = [
  [
    "APPROVED",
    "Descuenta unidades, libera la reserva y crea una entrega",
    "Deduct stock, release hold and start delivery",
    "Pedido pagado",
    "Paid order",
  ],
  [
    "PENDING",
    "Conserva la reserva y vuelve a consultar sin cobrar de nuevo",
    "Keep the hold and query again without charging",
    "En verificación",
    "Verifying",
  ],
  [
    "REJECTED",
    "Libera la reserva y conserva el carrito",
    "Release hold and keep cart",
    "Elegir otro medio",
    "Choose another method",
  ],
  [
    "FAILED",
    "Registra el fallo confirmado y libera la reserva",
    "Record confirmed failure and release hold",
    "Revisar el intento",
    "Review attempt",
  ],
  [
    "PARTIAL_EXPIRED",
    "Conserva el registro del abono para revisión sin despachar",
    "Keep partial amount for review and hold shipment",
    "Solicitar revisión",
    "Request review",
  ],
];
export function Flow({ locale }: { locale: AppLocale }) {
  const es = locale === "es";
  const [direct, setDirect] = useState(false);
  const [outcome, setOutcome] = useState(0);
  const actors = [
    es ? "Usuario final" : "Shopper",
    es ? "Comercio" : "Merchant",
    "Placetopay",
  ];
  const selected = branches[outcome];
  const steps: Step[] = [
    ...start,
    ...(direct ? gateway : web),
    [2, 1, selected[0], selected[0]],
    [1, 1, selected[1], selected[2]],
    [1, 0, selected[3], selected[4]],
  ];
  return (
    <div className="mt-9">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex gap-1 border border-[var(--line)] p-1">
          {["WebCheckout", "API Gateway"].map((name, i) => (
            <button
              type="button"
              key={name}
              aria-pressed={direct === !!i}
              onClick={() => {
                setDirect(!!i);
                setOutcome(0);
              }}
              className="min-h-11 px-4 text-sm font-bold aria-pressed:bg-[var(--signal)] aria-pressed:text-black"
            >
              {name}
            </button>
          ))}
        </div>
        <label className="flex flex-wrap items-center gap-3 text-sm font-semibold">
          {es ? "Resultado de la consulta" : "Query outcome"}
          <select
            value={outcome}
            onChange={(e) => setOutcome(Number(e.target.value))}
            className="min-h-11 border border-[var(--line)] bg-[var(--surface)] px-3 font-mono"
          >
            {branches.slice(0, direct ? 4 : 5).map(([name], i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <section
        className="mt-6 border border-[var(--line)] bg-[var(--surface)]"
        aria-live="polite"
      >
        <h2 className="flex flex-wrap justify-between gap-2 bg-[#111315] px-5 py-4 font-display text-xl font-bold text-white">
          {direct ? "API Gateway" : "WebCheckout"}{" "}
          <span className="font-mono text-sm text-[var(--signal)]">
            {selected[0]}
          </span>
        </h2>
        <div className="sticky top-[72px] z-10 grid grid-cols-3 bg-[var(--surface-raised)] py-4 text-center text-xs font-bold sm:text-base print:static">
          {actors.map((a) => (
            <span key={a}>{a}</span>
          ))}
        </div>
        <ol className="relative py-4">
          {actors.map((actor, i) => (
            <li
              aria-hidden
              key={actor}
              style={{ left: ((i + 0.5) * 100) / 3 + "%" }}
              className="absolute inset-y-0 hidden border-l border-dashed border-[var(--line)] md:block"
            />
          ))}
          {steps.map(([from, to, spanish, english], i) => (
            <li
              key={i}
              className="relative grid gap-1 border-b border-[var(--line)] px-4 py-3 last:border-none md:block md:min-h-20 md:border-0 md:px-0"
            >
              <span className="font-mono text-xs font-semibold text-[var(--action)] md:absolute md:left-5 md:top-5">
                {String(i + 1).padStart(2, "0")}{" "}
                <span className="md:sr-only">
                  {actors[from]} → {actors[to]}
                </span>
              </span>
              <div
                className="md:absolute md:top-3 md:text-center"
                style={{
                  left:
                    from === to
                      ? "25%"
                      : ((Math.min(from, to) + 0.5) * 100) / 3 + "%",
                  right:
                    from === to
                      ? "25%"
                      : ((2.5 - Math.max(from, to)) * 100) / 3 + "%",
                }}
              >
                <span
                  className={`relative inline-block px-2 py-1 text-sm font-semibold ${from === to ? "bg-[var(--surface-raised)]" : i === steps.length - 3 ? "bg-[var(--signal)] font-mono text-black" : "bg-[var(--surface)]"}`}
                >
                  {es ? spanish : english}
                </span>
                {from !== to && (
                  <div className="relative mt-1 hidden border-t border-current md:block">
                    <span
                      className={`absolute -top-[13px] ${from < to ? "-right-1" : "-left-1"}`}
                    >
                      {from < to ? "▶" : "◀"}
                    </span>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
      <p className="mt-5 max-w-3xl text-sm leading-7 text-[var(--muted)]">
        {es
          ? "La notificación puede llegar antes o después del regreso. En ambos casos el servidor comprueba la referencia, el monto y la moneda. Un tiempo de espera agotado deja el pedido en verificación."
          : "Notification and return may occur in any order. The server checks reference, amount and currency. A timeout leaves the order under review."}
      </p>
    </div>
  );
}
