import { useEffect, useState } from "react";
import { api } from "../api/client";

const COLORES = ["#1d9e75", "#2f6fdb", "#f2a33a", "#d9534f", "#8a63d2", "#16a3b8", "#7a8b99"];

function pesos(valor) {
  return `$${Math.round(valor ?? 0).toLocaleString("es-CL")}`;
}

// Tarjeta con una métrica principal.
function Indicador({ titulo, valor, detalle, color = "var(--verde-oscuro)" }) {
  return (
    <div className="tarjeta" style={{ borderTop: `4px solid ${color}` }}>
      <p className="suave" style={{ margin: 0 }}>{titulo}</p>
      <p style={{ fontSize: 26, fontWeight: 700, color, margin: "6px 0 2px" }}>{valor}</p>
      {detalle && <p className="suave" style={{ margin: 0 }}>{detalle}</p>}
    </div>
  );
}

// Barra de progreso: cuánto del monto mensual ya se gastó.
function ProgresoSaldo({ gastado, monto }) {
  if (!monto) return null;
  const porcentaje = Math.min(Math.round((gastado / monto) * 100), 100);
  const color = porcentaje >= 90 ? "#d9534f" : porcentaje >= 70 ? "#f2a33a" : "#1d9e75";

  return (
    <div className="tarjeta">
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <strong>Monto mensual usado</strong>
        <span style={{ fontWeight: 700, color }}>{porcentaje}%</span>
      </div>
      <div style={{ background: "#eef2f0", borderRadius: 999, height: 14, marginTop: 10 }}>
        <div style={{ width: `${porcentaje}%`, background: color, borderRadius: 999, height: 14 }} />
      </div>
      <p className="suave" style={{ marginBottom: 0 }}>
        {pesos(gastado)} de {pesos(monto)}
      </p>
    </div>
  );
}

// Gráfico de dona en SVG con el gasto por categoría.
function Dona({ items }) {
  if (items.length === 0) return <p className="vacio">Sin gastos este mes.</p>;

  const total = items.reduce((suma, i) => suma + i.total, 0);
  const radio = 60;
  const circunferencia = 2 * Math.PI * radio;
  const segmentos = items.map((item, i) => {
    const largo = (item.total / total) * circunferencia;
    const desplazamiento = items
      .slice(0, i)
      .reduce((suma, anterior) => suma + (anterior.total / total) * circunferencia, 0);
    return { ...item, largo, desplazamiento, color: COLORES[i % COLORES.length] };
  });

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
      <svg width="160" height="160" viewBox="0 0 160 160" role="img" aria-label="Gasto por categoría">
        <g transform="rotate(-90 80 80)">
          {segmentos.map((s) => (
            <circle
              key={s.categoria}
              cx="80"
              cy="80"
              r={radio}
              fill="none"
              stroke={s.color}
              strokeWidth="24"
              strokeDasharray={`${s.largo} ${circunferencia - s.largo}`}
              strokeDashoffset={-s.desplazamiento}
            />
          ))}
        </g>
        <text x="80" y="76" textAnchor="middle" fontSize="12" fill="#6b6b66">Total</text>
        <text x="80" y="96" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0f6e56">
          {pesos(total)}
        </text>
      </svg>
      <ul style={{ listStyle: "none", padding: 0, margin: 0, flex: 1, minWidth: 160 }}>
        {segmentos.map((s) => (
          <li key={s.categoria} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <span style={{ width: 12, height: 12, borderRadius: 3, background: s.color }} />
            <span style={{ flex: 1 }}>{s.categoria}</span>
            <strong>{Math.round((s.total / total) * 100)}%</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Gráfico de columnas en SVG con el gasto de cada día del mes.
function Columnas({ items }) {
  if (items.length === 0) return <p className="vacio">Sin gastos este mes.</p>;

  const alto = 160;
  const ancho = Math.max(items.length * 44, 280);
  const maximo = Math.max(...items.map((i) => i.total));

  return (
    <div style={{ overflowX: "auto" }}>
      <svg width={ancho} height={alto + 40} role="img" aria-label="Gasto por día">
        {items.map((item, i) => {
          const h = Math.max((item.total / maximo) * alto, 4);
          const x = i * 44 + 10;
          return (
            <g key={item.dia}>
              <title>{`${item.dia}: ${pesos(item.total)}`}</title>
              <rect x={x} y={alto - h + 10} width="28" height={h} rx="5" fill="#1d9e75" />
              <text x={x + 14} y={alto + 30} textAnchor="middle" fontSize="11" fill="#6b6b66">
                {item.dia.slice(8, 10)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// Barras horizontales para los locales donde más gasta.
function Ranking({ items }) {
  if (items.length === 0) return <p className="vacio">Sin consumos en locales.</p>;

  const maximo = Math.max(...items.map((i) => i.total));
  return items.map((item, i) => (
    <div key={item.local} style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span>{i + 1}. {item.local}</span>
        <strong>{pesos(item.total)}</strong>
      </div>
      <div style={{ background: "#eef2f0", borderRadius: 6, height: 10, marginTop: 4 }}>
        <div
          style={{
            width: `${(item.total / maximo) * 100}%`,
            background: COLORES[(i + 1) % COLORES.length],
            borderRadius: 6,
            height: 10,
          }}
        />
      </div>
    </div>
  ));
}

export default function Dashboard() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelado = false;

    api
      .get("/dashboard")
      .then((data) => {
        if (!cancelado) setDatos(data);
      })
      .catch((err) => {
        if (!cancelado) setError(err.message);
      });

    return () => {
      cancelado = true;
    };
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!datos) return <p className="cargando">Cargando…</p>;

  const { resumen, proyeccion } = datos;

  return (
    <>
      <h1 style={{ marginBottom: 4 }}>Mi dashboard</h1>
      <p className="suave" style={{ marginTop: 0 }}>Resumen de tu gasto en {datos.mes}</p>

      {proyeccion.supera_monto_mensual && (
        <p className="error">
          ⚠️ A este ritmo gastarás {pesos(proyeccion.gasto_estimado_fin_de_mes)} este mes y superarás tu
          monto mensual de {pesos(datos.monto_mensual)}.
        </p>
      )}

      <div className="grilla">
        <Indicador titulo="Saldo disponible" valor={pesos(resumen.saldo_actual)} />
        <Indicador
          titulo="Puedes gastar por día"
          valor={pesos(resumen.presupuesto_diario)}
          detalle={`Quedan ${resumen.dias_restantes_mes} días`}
          color="#2f6fdb"
        />
        <Indicador
          titulo="Total gastado"
          valor={pesos(resumen.total_gastado)}
          detalle={`${datos.cantidad_gastos} gastos · promedio ${pesos(datos.gasto_promedio)}`}
          color="#f2a33a"
        />
        <Indicador
          titulo="Proyección a fin de mes"
          valor={pesos(proyeccion.gasto_estimado_fin_de_mes)}
          detalle={proyeccion.supera_monto_mensual ? "Supera tu monto mensual" : "Dentro de tu monto mensual"}
          color={proyeccion.supera_monto_mensual ? "#d9534f" : "#1d9e75"}
        />
      </div>

      <ProgresoSaldo gastado={resumen.total_gastado} monto={datos.monto_mensual} />

      <div className="grilla">
        <div className="tarjeta">
          <h3 style={{ marginTop: 0 }}>Gasto por categoría</h3>
          <Dona items={datos.por_categoria} />
        </div>
        <div className="tarjeta">
          <h3 style={{ marginTop: 0 }}>Locales donde más gastas</h3>
          <Ranking items={datos.top_locales} />
        </div>
      </div>

      <div className="tarjeta">
        <h3 style={{ marginTop: 0 }}>Gasto por día</h3>
        <Columnas items={datos.por_dia} />
      </div>
    </>
  );
}
