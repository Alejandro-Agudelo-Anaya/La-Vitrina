"use client";
import { useState } from "react";

const fields = [
  [
    "reference",
    "VIT-01",
    "¿De quién es el pedido?",
    "Es la etiqueta que crea Vitrina para reconocer esta compra. Se conserva cuando la tienda pregunta por el resultado.",
  ],
  [
    "currency",
    "COP",
    "¿En qué moneda se paga?",
    "COP significa pesos colombianos. Antes de despachar, Vitrina confirma que el banco usó la misma moneda.",
  ],
  [
    "total",
    489900,
    "¿Cuánto debe pagar el cliente?",
    "La tienda calcula el precio en el servidor. En esta compra son $489.900, escritos sin puntos en el JSON.",
  ],
  [
    "requestId",
    123,
    "¿Qué sesión debo consultar?",
    "Placetopay entrega este número al crear una sesión de WebCheckout. La tienda lo usa para consultar el resultado.",
  ],
  [
    "status",
    "APPROVED",
    "¿Qué pasó con el pago?",
    "La sesión quedó aprobada. La tienda comprueba los demás datos antes de entregar. Un OK al crear la sesión solo indica que se creó.",
  ],
] as const;
export function MessageExplorer() {
  const [selected, select] = useState(0);
  const [, , title, note] = fields[selected];
  function entry(i: number, indent = 0, comma = true) {
    const [name, value] = fields[i];
    return (
      <button
        style={{ paddingLeft: 12 + indent * 14 }}
        onClick={() => select(i)}
        aria-pressed={selected === i}
        key={name}
      >
        <span>&quot;{name}&quot;</span>: {JSON.stringify(value)}
        {comma ? "," : ""}
      </button>
    );
  }
  return (
    <section>
      <h2>Aprende a leer un JSON</h2>
      <p>
        Un JSON organiza datos en pares de nombre y valor. Pulsa un campo de
        esta consulta de ejemplo para descubrir qué significa.
      </p>
      <div className="dictionary">
        <div className="json">
          {"{"}
          {entry(3, 1)}
          {entry(4, 1)}
          {entry(0, 1)}
          <div style={{ paddingLeft: 26 }}>&quot;amount&quot;: {"{"}</div>
          {entry(1, 2)}
          {entry(2, 2, false)}
          <div style={{ paddingLeft: 26 }}>{"}"}</div>
          {"}"}
        </div>
        <div aria-live="polite">
          <small>{fields[selected][0]}</small>
          <h3>{title}</h3>
          <p>{note}</p>
        </div>
      </div>
    </section>
  );
}
