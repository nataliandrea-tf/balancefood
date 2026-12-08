import { useEffect, useState } from "react";
import { api } from "../api/client";

// Barra horizontal simple: el ancho es proporcional al mayor valor de la lista.
function Barra({ etiqueta, total, maximo }) {
  const ancho = maximo > 0 ? Math.max((total / maximo) * 100, 2) : 0;

  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span>{etiqueta}</span>
        <span className="precio">${total}</span>
      </div>
      <div style={{ background: "#e8f3ef", borderRadius: 6, height: 10 }}>
        <div
          style={{ width: `${ancho}%`, background: "var(--verde, #1d9e75)", borderRadius: 6, height: 10 }}
        />
      </div>
    </div>
  );
}

function ListaBarras({ items, etiqueta, vacio }) {
  if (items.length === 0) return <p className="vacio">{vacio}</p>;

  const maximo = Math.max(...items.map((i) => i.total));
  return items.map((item) => (
    <Barra key={item[etiqueta]} etiqueta={item[etiqueta]} total={item.total} maximo={maximo} />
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
      <h1>Mi dashboard · {datos.mes}</h1>

      {proyeccion.supera_monto_mensual && (
        <p className="error">
          A este ritmo gastarás ${proyeccion.gasto_estimado_fin_de_mes} este mes y superarás tu monto
          mensual de ${datos.monto_mensual}.
        </p>
      )}

      <div className="grilla">
        <div className="tarjeta">
          <p className="suave">Saldo disponible</p>
          <p className="precio">${resumen.saldo_actual ?? 0}</p>
        </div>
        <div className="tarjeta">
          <p className="suave">Total gastado</p>
          <p className="precio">${resumen.total_gastado}</p>
        </div>
        <div className="tarjeta">
          <p className="suave">Puedes gastar por día</p>
          <p className="precio">${resumen.presupuesto_diario ?? 0}</p>
        </div>
        <div className="tarjeta">
          <p className="suave">Gastos del mes · promedio</p>
          <p className="precio">
            {datos.cantidad_gastos} · ${datos.gasto_promedio ?? 0}
          </p>
        </div>
        <div className="tarjeta">
          <p className="suave">Proyección a fin de mes</p>
          <p className="precio">${proyeccion.gasto_estimado_fin_de_mes}</p>
        </div>
      </div>

      <div className="grilla">
        <div className="tarjeta">
          <h3>Gasto por categoría</h3>
          <ListaBarras items={datos.por_categoria} etiqueta="categoria" vacio="Sin gastos este mes." />
        </div>
        <div className="tarjeta">
          <h3>Locales donde más gastas</h3>
          <ListaBarras items={datos.top_locales} etiqueta="local" vacio="Sin consumos en locales." />
        </div>
        <div className="tarjeta">
          <h3>Gasto por día</h3>
          <ListaBarras items={datos.por_dia} etiqueta="dia" vacio="Sin gastos este mes." />
        </div>
      </div>
    </>
  );
}
