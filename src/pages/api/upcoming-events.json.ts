import type { APIRoute } from 'astro';
import { CALENDAR_YEAR, calendarEvents } from '../../features/calendario/data/calendarEvents';
import { withBase } from '../../lib/paths';

/**
 * Endpoint estático con los eventos del calendario que todavía no terminaron.
 *
 * El sitio se publica en GitHub Pages, así que este JSON se genera en cada
 * build (`/api/upcoming-events.json`) y no recibe parámetros: `?limit=` se
 * ignora. Por eso cada evento trae `startDate` y `endDate`, para que quien lo
 * consuma (el bot de Discord) vuelva a filtrar por la fecha del día y recorte
 * la cantidad que quiera mostrar.
 *
 * Mantiene los campos `title`, `description` y `date` del endpoint que usaba
 * el bot antes, para que siga funcionando sin cambios.
 */

const TIMEZONE = 'America/Argentina/Buenos_Aires';

/** Fecha de hoy en Argentina como `YYYY-MM-DD` (el build corre en UTC). */
function todayIsoInArgentina(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export const GET: APIRoute = ({ site }) => {
  const now = new Date();
  const todayIso = todayIsoInArgentina(now);
  const calendarPath = withBase('/calendario');
  const calendarUrl = site ? new URL(calendarPath, site).href : calendarPath;

  const events = [...calendarEvents]
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.endDate.localeCompare(b.endDate))
    .filter((event) => event.endDate >= todayIso)
    .map((event) => ({
      id: event.id,
      title: event.title,
      description: event.description,
      // Compatibilidad con el formato anterior: una sola fecha `YYYY-MM-DD`.
      date: event.startDate,
      startDate: event.startDate,
      endDate: event.endDate,
      dateDisplay: event.dateDisplay,
      category: event.category,
      period: event.period,
      isConfirmed: event.isConfirmed,
      url: `${calendarUrl}#${event.id}`,
    }));

  const body = {
    generatedAt: now.toISOString(),
    timezone: TIMEZONE,
    calendarYear: CALENDAR_YEAR,
    calendarUrl,
    count: events.length,
    events,
  };

  return new Response(JSON.stringify(body, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
