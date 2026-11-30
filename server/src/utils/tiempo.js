const ZONA = 'America/Argentina/Buenos_Aires';

// '09:30' o '09:30:00' -> 570
export function aMinutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

// 570 -> '09:30'
export function aHora(minutos) {
  const h = String(Math.floor(minutos / 60)).padStart(2, '0');
  const m = String(minutos % 60).padStart(2, '0');
  return `${h}:${m}`;
}

// Railway corre en UTC, así que calculamos "ahora" en hora argentina
export function ahoraArgentina() {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const get = (tipo) => partes.find((p) => p.type === tipo).value;
  return {
    fecha: `${get('year')}-${get('month')}-${get('day')}`,
    minutos: (Number(get('hour')) % 24) * 60 + Number(get('minute')),
  };
}

// 'YYYY-MM-DD' -> 0 (domingo) ... 6 (sábado)
export function diaSemana(fecha) {
  return new Date(`${fecha}T00:00:00Z`).getUTCDay();
}

export function esFechaValida(fecha) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const d = new Date(`${fecha}T00:00:00Z`);
  return !isNaN(d) && d.toISOString().startsWith(fecha);
}