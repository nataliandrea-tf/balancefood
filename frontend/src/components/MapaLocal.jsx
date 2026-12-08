// Mapa de Google Maps con la ubicación del local. Usa el mapa embebido por
// dirección, que no requiere API key, y un enlace para abrir la ruta en Google Maps.
export default function MapaLocal({ direccion }) {
  const consulta = encodeURIComponent(`${direccion}, Chile`);

  return (
    <div className="tarjeta" style={{ marginTop: 16 }}>
      <iframe
        title="Ubicación del local"
        src={`https://www.google.com/maps?q=${consulta}&output=embed`}
        width="100%"
        height="280"
        style={{ border: 0, borderRadius: 8 }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <a
        href={`https://www.google.com/maps/search/?api=1&query=${consulta}`}
        target="_blank"
        rel="noreferrer"
      >
        Abrir en Google Maps
      </a>
    </div>
  );
}
