# Laboratorio económico

Centro de mando financiero personal: patrimonio, deudas, simulador de independencia financiera, comparador de inversiones en Colombia e historial mensual.

## Cómo funciona

- **`index.html`**: la página completa. Todos los cálculos ocurren en tu navegador.
- **Tus datos personales** (activos, deudas, historial) se guardan solo en el navegador donde los escribes. Nunca se suben a este repositorio. Usa la sección «Copia de seguridad» para exportarlos o pasarlos a otro dispositivo.
- **`data/mercado.json`**: datos públicos de mercado (TRM, inflación, tasa del Banco de la República y tasas de referencia). La página los lee al abrirse.

## Motor de análisis

- **Capa 1, tus prioridades:** reglas sobre tus propios datos (deudas caras, fondo de emergencia, dinero que pierde contra la inflación, concentración, exposición al dólar, tasa de ahorro).
- **Capa 2, señales del mercado:** postura Favorable / Neutral / Precaución para renta fija, dólar y S&P 500, con los datos, el riesgo, qué cambiaría la señal y el nivel de confianza. Las calcula `scripts/senales.mjs` con la TRM oficial (datos.gov.co) y el S&P 500 de FRED.
- **Capa 3, lectura semanal con IA:** cada lunes, una tarea programada de Claude escribe en `data/mercado.json` → `lectura` un análisis con escenario, postura por mercado, riesgos, qué vigilar, valoración del S&P 500 (P/E) y fuentes con fecha.

## Actualización automática

- **TRM**: la actualiza cada día el flujo de GitHub Actions `actualizar-datos.yml`, con el dato oficial de la Superintendencia Financiera publicado en datos.gov.co. Se puede ejecutar a mano desde la pestaña *Actions*.
- **Inflación, tasa del Banco de la República y tasas del comparador**: no tienen una API pública cómoda; se actualizan con una tarea programada de Claude que revisa las fuentes oficiales.

No es asesoría financiera.
