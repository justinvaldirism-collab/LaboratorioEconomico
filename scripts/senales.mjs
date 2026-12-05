// Calcula las señales técnicas del motor (capa 2) y las guarda en data/mercado.json → senales.
// TRM: Superintendencia Financiera (datos.gov.co). S&P 500: FRED (Reserva Federal de San Luis), sin clave.
// Si una fuente falla, conserva la señal anterior de esa fuente y sigue con la otra.
import { readFile, writeFile } from 'node:fs/promises';

const RUTA = new URL('../data/mercado.json', import.meta.url);
const media = a => a.reduce((s, x) => s + x, 0) / a.length;
const desv = a => { const m = media(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const r4 = x => Math.round(x * 1e4) / 1e4;
const r2 = x => Math.round(x * 100) / 100;

function indicadores(serie) {
  // serie: [{fecha, valor}] en orden ascendente, solo días hábiles con dato
  const v = serie.map(p => p.valor), n = v.length, ult = serie[n - 1];
  if (n < 210) throw new Error(`Serie corta (${n} datos)`);
  const prom200 = media(v.slice(-200));
  const ret = v.slice(1).map((x, i) => Math.log(x / v[i]));
  const vol30 = desv(ret.slice(-30)) * Math.sqrt(252);
  const max252 = Math.max(...v.slice(-252));
  const hace = (k) => v[Math.max(0, n - 1 - k)];
  return {
    actual: r2(ult.valor), fecha: ult.fecha, prom200: r2(prom200),
    dif200: r4(ult.valor / prom200 - 1), vol30: r4(vol30),
    max52: r2(max252), caida: r4(ult.valor / max252 - 1),
    cambio30: r4(ult.valor / hace(21) - 1), cambio1a: r4(ult.valor / hace(252) - 1), datos: n,
  };
}

async function trm() {
  const url = 'https://www.datos.gov.co/resource/32sa-8pi3.json?$select=valor,vigenciadesde&$order=vigenciadesde%20DESC&$limit=400';
  const r = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`datos.gov.co ${r.status}`);
  const filas = (await r.json()).map(f => ({ fecha: String(f.vigenciadesde).slice(0, 10), valor: Number(f.valor) }))
    .filter(p => p.valor > 1000 && p.valor < 10000 && /^\d{4}-\d{2}-\d{2}$/.test(p.fecha)).reverse();
  return { ...indicadores(filas), fuente: 'Superintendencia Financiera (datos.gov.co)' };
}

async function sp500() {
  const r = await fetch('https://fred.stlouisfed.org/graph/fredgraph.csv?id=SP500');
  if (!r.ok) throw new Error(`FRED ${r.status}`);
  const filas = (await r.text()).trim().split('\n').slice(1).map(l => l.split(','))
    .map(([fecha, x]) => ({ fecha, valor: Number(x) }))
    .filter(p => /^\d{4}-\d{2}-\d{2}$/.test(p.fecha) && p.valor > 0);
  return { ...indicadores(filas.slice(-400)), fuente: 'FRED, Reserva Federal de San Luis (serie SP500)' };
}

const datos = JSON.parse(await readFile(RUTA, 'utf8'));
const antes = JSON.stringify(datos.senales || {});
datos.senales = datos.senales || {};
for (const [k, f] of [['trm', trm], ['sp500', sp500]]) {
  try { datos.senales[k] = await f(); console.log(k, JSON.stringify(datos.senales[k])); }
  catch (e) { console.error(`No se pudo calcular ${k}: ${e.message}. Se conserva el valor anterior.`); }
}
if (JSON.stringify(datos.senales) !== antes) {
  datos.senales.calculado = new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 19) + '-05:00';
  await writeFile(RUTA, JSON.stringify(datos, null, 2) + '\n');
}
