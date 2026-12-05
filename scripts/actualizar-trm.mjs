// Actualiza la TRM de data/mercado.json con el dato oficial de la Superintendencia Financiera (datos.gov.co).
// Solo escribe si el dato es válido y distinto del guardado.
import { readFile, writeFile } from 'node:fs/promises';

const RUTA = new URL('../data/mercado.json', import.meta.url);
const API = 'https://www.datos.gov.co/resource/32sa-8pi3.json?$order=vigenciadesde%20DESC&$limit=1';

const res = await fetch(API, { headers: { Accept: 'application/json' } });
if (!res.ok) throw new Error(`datos.gov.co respondió ${res.status}`);
const [fila] = await res.json();
if (!fila) throw new Error('datos.gov.co no devolvió registros');

const valor = Number(fila.valor);
const fecha = String(fila.vigenciadesde || '').slice(0, 10);
const hasta = String(fila.vigenciahasta || '').slice(0, 10);
if (!(valor > 1000 && valor < 10000) || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
  throw new Error(`Dato inválido: ${JSON.stringify(fila)}`);
}

const datos = JSON.parse(await readFile(RUTA, 'utf8'));
const antes = datos.trm || {};
if (antes.valor === valor && antes.fecha === fecha) {
  console.log(`Sin cambios: TRM ${valor} vigente desde ${fecha}`);
  process.exit(0);
}
if (antes.valor && Math.abs(valor / antes.valor - 1) > 0.1) {
  throw new Error(`Cambio sospechoso (>10%): ${antes.valor} → ${valor}. No se escribe.`);
}

datos.trm = { valor, fecha, hasta, fuente: 'Superintendencia Financiera (datos.gov.co)' };
const ahora = new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 19) + '-05:00';
datos.actualizado = ahora;
await writeFile(RUTA, JSON.stringify(datos, null, 2) + '\n');
console.log(`TRM: ${antes.valor ?? '—'} → ${valor} (vigente desde ${fecha})`);
