"use client";
import { MessageExplorer } from "./message-explorer";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle,
  Clock,
  Lightbulb,
  List,
  MagnifyingGlass,
  Question,
  X,
  XCircle,
} from "@phosphor-icons/react";
import { guide, normalize, payloads } from "../data/guide";
import { basics } from "../data/basics";
import { Example } from "./study-hub";
import { Actor } from "./actors";
import "./academy.css";

const sections: Record<number, string> = {
  0: "Primeros pasos",
  3: "Integración de pagos",
  11: "Operaciones y pruebas",
  15: "Preparar la sustentación",
};
const names = [
  "El viaje de un pago",
  "Cómo funciona la tienda",
  "Carrito e inventario",
  "WebCheckout",
  "Firma y requestId",
  "Estados del pago",
  "Preautorización",
  "Suscripción y recurrencia",
  "API Gateway",
  "Dispersión",
  "Notificaciones",
  "Envíos y simulación",
  "Pagos parciales",
  "Tokens y devoluciones",
  "Evidencias reales",
  "Error 102",
  "Caso CLARO",
  "Sunshine · Explicar",
  "Sunshine · Escalar",
  "Ensayo final",
];
const glossary = [
  [
    "API",
    "Un contrato entre programas. Indica qué pedir, dónde enviarlo y cómo leer la respuesta.",
  ],
  [
    "Endpoint",
    "La dirección de una operación. Por ejemplo, /api/session sirve para crear una sesión.",
  ],
  [
    "Payload",
    "Los datos que viajan en una petición o respuesta. JSON los organiza en campos y valores.",
  ],
  [
    "Sandbox",
    "Un entorno para ensayar pagos con datos de prueba sin mover dinero real.",
  ],
  [
    "Nonce y seed",
    "El nonce es un valor aleatorio nuevo. El seed indica la fecha y hora de la petición.",
  ],
  [
    "Idempotencia",
    "Repetir la misma operación sin repetir su efecto. Por ejemplo, reintentar sin crear dos pedidos.",
  ],
  [
    "Conciliar",
    "Comparar lo que guardó la tienda con lo que confirma Placetopay y resolver las diferencias.",
  ],
  [
    "ORM",
    "Una herramienta para trabajar con tablas desde el código. En Vitrina se usa Drizzle.",
  ],
  [
    "Token",
    "Un identificador privado que representa un medio de pago autorizado.",
  ],
  ["Webhook", "Un aviso que un servidor envía a otro cuando ocurre un evento."],
];

const states = [
  [
    "Aprobado",
    "APPROVED",
    "La tienda confirma el pedido",
    "Se descuenta la chaqueta una sola vez y empieza la entrega.",
    "2 disponibles · 0 reservadas",
    CheckCircle,
  ],
  [
    "Pendiente",
    "PENDING",
    "La chaqueta sigue apartada",
    "La tienda vuelve a consultar el mismo pago. No le pidas al cliente que pague otra vez.",
    "2 disponibles · 1 reservada",
    Clock,
  ],
  [
    "Rechazado",
    "REJECTED",
    "La chaqueta vuelve al inventario",
    "La tienda libera la reserva y conserva el carrito para intentar con otro medio.",
    "3 disponibles · 0 reservadas",
    XCircle,
  ],
] as const;
function Simulator() {
  const [index, set] = useState(0);
  const [, code, title, note, stock, Icon] = states[index];
  return (
    <section className="sim">
      <div className="kicker">Simulador · Sin cobros</div>
      <h2>¿Qué pasa con la chaqueta?</h2>
      <p>
        Hay 3 unidades antes de comprar. Cambia la respuesta del pago y mira
        cómo queda el inventario.
      </p>
      <div className="choices">
        {states.map(([label, , , , , Symbol], i) => (
          <button key={label} aria-pressed={index === i} onClick={() => set(i)}>
            <Symbol size={20} weight="fill" />
            {label}
          </button>
        ))}
      </div>
      <div className={"verdict v" + index} aria-live="polite">
        <div>
          <b>
            <Icon size={20} weight="fill" /> {code}
          </b>
          <h3>{title}</h3>
          <p>{note}</p>
        </div>
        <div className="stock">
          <div>
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={i === 2 ? ["gone", "hold", ""][index] : ""}
              >
                <svg viewBox="0 0 42 42" width="38" aria-hidden="true">
                  <path
                    d="M13 4l5 3h6l5-3 8 6 4 20-6 2-5-15v21H12V17L7 32l-6-2 4-20Z"
                    fill="currentColor"
                    stroke="currentColor"
                  />
                  <path
                    d="M21 8v29M13 4l8 8 8-8M13 30l5-4m6 0 5 4"
                    stroke="white"
                    fill="none"
                  />
                </svg>
              </span>
            ))}
          </div>
          {stock}
        </div>
      </div>
    </section>
  );
}
function RenewalDemo() {
  const [choice, choose] = useState(0);
  const options = [
    [
      "Aprobado",
      "15 de marzo",
      "2 facturas",
      "El segundo pago suma un mes. Ana sigue comprando con descuento.",
    ],
    [
      "Pendiente",
      "15 de febrero",
      "1 factura",
      "El servidor consulta el mismo pago. El acceso termina si vence el período anterior antes de la aprobación.",
    ],
    [
      "Rechazado",
      "15 de febrero",
      "1 factura",
      "El cobro falló. El autopago se detiene y Ana puede volver a suscribirse.",
    ],
    [
      "Canceló antes",
      "15 de febrero",
      "1 factura",
      "Ana desactivó el autopago antes del vencimiento. La tienda eliminó su token y no envía otro cobro.",
    ],
  ];
  const [, date, bills, reason] = options[choice];
  return (
    <section className="sim">
      <div className="kicker">Ensayo interactivo · sin cobros</div>
      <h2>¿Qué ocurre el 15 de febrero?</h2>
      <p>
        Ana pagó el 15 de enero. Elige qué ocurre al terminar su primer mes.
      </p>
      <div className="choices">
        {options.map(([title], i) => (
          <button
            key={title}
            aria-pressed={choice === i}
            onClick={() => choose(i)}
          >
            {title}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <strong>
          Acceso hasta el {date} · {bills}
        </strong>
        <p>{reason}</p>
      </div>
      <Link className="inline-guide" href="/es/membership">
        Practicar en Vitrina+ <ArrowUpRight />
      </Link>
    </section>
  );
}
function Lesson({ index }: { index: number }) {
  const lesson = guide[index],
    id = lesson.id;
  const [title, intro, a, b, c, question, answer] = basics[id];
  const [choice, setChoice] = useState<number | null>(null);
  const examples = payloads(id);
  const flow = ["demo", "checkout", "gateway", "notifications"].includes(id);
  const wrong = [
    ["El usuario volvió a la tienda.", "El navegador recibió HTTP 200."],
    ["En el formulario de compra.", "En la URL de retorno."],
    [
      "Sí, si los dos tienen el producto en el carrito.",
      "Sí, si pagan con métodos distintos.",
    ],
    [
      "Sí, basta con abrir la página de resultado.",
      "Sí, basta con tener el requestId.",
    ],
    ["Porque la tienda ya cobró dos veces.", "Porque el monto es el mismo."],
    [
      "Creas una segunda orden y cobras de nuevo.",
      "Despachas y revisas al final del día.",
    ],
  ];
  const solutions = wrong[index] ? [...wrong[index]] : [];
  const correct = (index + 1) % 3;
  solutions.splice(correct, 0, answer);
  return (
    <article>
      <div className="lesson-meta">
        Lección {String(index + 1).padStart(2, "0")}{" "}
        <span> / {guide.length}</span>
      </div>
      <h1>{title}</h1>
      <p className="lead">{intro}</p>
      <div className={"stages " + (index === 0 ? "illustrated" : "")}>
        {[a, b, c].map((label, i) => (
          <div className={"stage s" + i} key={label}>
            {index === 0 ? (
              <Actor index={i} />
            ) : (
              <small>
                {id === "dispersion"
                  ? ["Total", "Destino A", "Destino B"][i]
                  : id === "evidence"
                    ? "Caso " + (i + 1)
                    : "0" + (i + 1)}
              </small>
            )}
            <h3>
              {index === 0 ? ["Tú", "La tienda", "Placetopay"][i] : label}
            </h3>
            {index === 0 && (
              <p>
                {
                  [
                    "Eliges la chaqueta y pulsas «Pagar».",
                    "Aparta una unidad y pide el pago por $489.900.",
                    "Procesa el pago e informa el resultado.",
                  ][i]
                }
              </p>
            )}
            {i < 2 && id !== "evidence" && id !== "dispersion" && (
              <span className="connector">
                <ArrowRight weight="bold" />
              </span>
            )}
          </div>
        ))}
      </div>
      {id === "subscription-recurrence" && <RenewalDemo />}
      {flow && (
        <Link className="inline-guide" href="/es/flow-diagram">
          Explorar el diagrama completo <ArrowUpRight />
        </Link>
      )}
      {["demo", "statuses", "cart-stock"].includes(id) && <Simulator />}
      {["demo", "gateway", "checkout"].includes(id) && (
        <section>
          <h2>Dos formas de pagar</h2>
          <div className="compare">
            {[
              [
                "WebCheckout",
                "Sales de la tienda para pagar en Placetopay. Al terminar vuelves con tu pedido.",
                "checkout",
              ],
              [
                "API Gateway",
                "Te quedas en la tienda. Su servidor envía la petición y consulta la respuesta.",
                "gateway",
              ],
            ].map(([name, desc, to]) => (
              <a key={to} href={"#" + to}>
                <strong>
                  {name} <ArrowUpRight />
                </strong>
                <p>{desc}</p>
              </a>
            ))}
          </div>
        </section>
      )}
      {[0, 3, 4, 8].includes(index) && <MessageExplorer />}
      <section className="practice">
        <div className="kicker">
          <Question size={20} /> Comprueba lo que entendiste
        </div>
        <h2>{question}</h2>
        {wrong[index] ? (
          solutions.map((text, i) => (
            <button
              className="option"
              key={text}
              onClick={() => setChoice(i)}
              aria-pressed={choice === i}
            >
              {String.fromCharCode(65 + i)} · {text}
            </button>
          ))
        ) : (
          <button
            className="option"
            onClick={() => setChoice(choice === null ? correct : null)}
          >
            {choice === null ? "Revelar respuesta" : "Ocultar respuesta"}
          </button>
        )}
        {choice !== null && (
          <p role="status">
            {choice === correct
              ? "✓ " + answer
              : "Inténtalo de nuevo. " + intro}
          </p>
        )}
      </section>
      <section>
        <h2>
          {index === 0
            ? "Tu guion de siete minutos"
            : index >= 15
              ? "Cómo responder en la sustentación"
              : "Un poco más de detalle"}
        </h2>
        {lesson.body.es.map((text, i) => (
          <p
            className={text.startsWith("Respuesta ·") ? "reply" : "detail"}
            key={i}
          >
            {text}
          </p>
        ))}
      </section>
      {examples.length > 0 && (
        <section>
          <h2>La petición y la respuesta</h2>
          <p>
            Abre cada ejemplo para ver los datos que viajan. Un payload es el
            contenido del mensaje. Los valores entre &lt; &gt; se reemplazan en
            el servidor.
          </p>
          {examples.map((x) => (
            <details key={x.label}>
              <summary>{x.label}</summary>
              <Example {...x} es />
            </details>
          ))}
        </section>
      )}
      <section>
        <h2>Glosario rápido</h2>
        {glossary.map(([word, def]) => (
          <details key={word}>
            <summary>{word}</summary>
            <p>{def}</p>
          </details>
        ))}
      </section>
      <div className="tip">
        <Lightbulb size={24} />
        <p>
          <strong>Para explicarlo en voz alta</strong>
          <br />
          {intro}
        </p>
      </div>
    </article>
  );
}
export function Academy() {
  const [position, set] = useState(0),
    [query, search] = useState(""),
    [open, toggle] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    function sync() {
      const id = window.location.hash.slice(1);
      set(
        Math.max(
          0,
          guide.findIndex((m) => m.id === id),
        ),
      );
      toggle(false);
      search("");
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    function key(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        e.target !== field.current &&
        !e.metaKey &&
        !e.ctrlKey
      ) {
        e.preventDefault();
        toggle(true);
        requestAnimationFrame(() => field.current?.focus());
      }
      if (e.key === "Escape") {
        search("");
        toggle(false);
        menu.current?.focus();
      }
    }
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("keydown", key);
    };
  }, []);
  const terms = normalize(query.trim()).split(/\s+/);
  function go(e: React.MouseEvent<HTMLAnchorElement>, i: number) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (window.location.hash !== "#" + guide[i].id)
      window.history.pushState(null, "", "#" + guide[i].id);
    set(i);
    toggle(false);
    search("");
    window.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
  }
  const matches = guide.map((m, i) => {
    const lines = [
      names[i],
      m.title.es,
      ...basics[m.id],
      ...(i === 0
        ? ["Aprende a leer un JSON · reference currency total requestId status"]
        : []),
      ...m.body.es,
      ...payloads(m.id).flatMap((x) => [x.label, ...x.json.split("\n")]),
      ...(i === 0 ? glossary.map((x) => x.join(" · ")) : []),
    ];
    const corpus = normalize(lines.join(" "));
    const snippet =
      lines.find((t) => terms.every((k) => normalize(t).includes(k))) ??
      lines.find((t) => normalize(t).includes(terms[0]));
    return terms.every((k) => corpus.includes(k)) ? (
      <div key={m.id}>
        {!query && sections[i] && (
          <div className="group-title">{sections[i]}</div>
        )}
        <a
          onClick={(e) => go(e, i)}
          href={"#" + m.id}
          aria-current={i === position ? "page" : undefined}
        >
          <span>{String(i + 1).padStart(2, "0")}</span>
          <div>
            {names[i]}
            {query && <small>{snippet}</small>}
          </div>
        </a>
      </div>
    ) : null;
  });
  return (
    <div className="academy" id="guide">
      <button
        ref={menu}
        className="topic-menu"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <List /> Índice y búsqueda{" "}
        <span>
          {position + 1} / {guide.length}
        </span>
      </button>
      <aside className={open ? "expanded" : ""}>
        <div className="brand">
          <BookOpen weight="duotone" size={32} />
          <div>
            Vitrina <span>/</span> Guía
          </div>
          <button
            aria-label="Cerrar índice"
            onClick={() => {
              toggle(false);
              menu.current?.focus();
            }}
          >
            <X />
          </button>
        </div>
        <label className="lookup">
          <MagnifyingGlass size={20} />
          <input
            aria-label="Buscar en la guía"
            ref={field}
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="Buscar un tema…"
          />
          <kbd>/</kbd>
        </label>
        <nav aria-label="Lecciones">
          {query && (
            <div className="group-title" role="status">
              {matches.filter(Boolean).length} resultados{" "}
              <button onClick={() => search("")}>Limpiar</button>
            </div>
          )}
          {matches}
        </nav>
        <Link className="back" href="/es">
          <ArrowLeft /> Volver a la tienda
        </Link>
      </aside>
      <main ref={main} tabIndex={-1}>
        <Lesson index={position} key={position} />
        <div className="turn">
          {position > 0 && (
            <a
              href={"#" + guide[position - 1].id}
              onClick={(e) => go(e, position - 1)}
            >
              ← Anterior
            </a>
          )}
          <a
            href={"#" + (guide[position + 1]?.id ?? "demo")}
            onClick={(e) => go(e, (position + 1) % guide.length)}
          >
            {names[position + 1] ?? "Volver al inicio"} →
          </a>
        </div>
        <div className="sources">
          <Link href="/es/payment-lab">Laboratorio ↗</Link>
          <Link href="/es/flow-diagram">Diagrama ↗</Link>
          <a href="https://docs.placetopay.dev/checkout">Docs Checkout ↗</a>
          <a href="https://docs.placetopay.dev/gateway/">Docs Gateway ↗</a>
          <a href="https://github.com/Alejandro-Agudelo-Anaya/La-Vitrina">
            Código ↗
          </a>
        </div>
      </main>
    </div>
  );
}
