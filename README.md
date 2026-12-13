# FinTrack — presupuesto personal en el navegador

App web para registrar gastos, compararlos contra un presupuesto mensual por categoría y ver la tendencia mes a mes. No tiene servidor ni cuenta: todo se guarda en el `localStorage` de tu navegador y se puede exportar a CSV.

**Demo con datos de ejemplo:** https://personal-budget-tracker-amber.vercel.app/?demo

![Resumen del mes con presupuesto contra gasto real](docs/dashboard.jpg)

## Qué hace

- **Resumen del mes:** ingreso, gastado, disponible y sin asignar; barras de presupuesto contra gasto real, dona de distribución y tabla por categoría con estado (OK, alerta desde 80 %, excedido arriba de 100 %).
- **Registro:** gastos con categoría, concepto, monto y fecha; lista de los últimos 20 con opción de borrar.
- **Tendencia:** gasto mensual contra ingreso y tabla por periodo; el mes en curso se marca como tal.
- **Configuración:** ingreso, moneda (7 monedas de América y euro) y categorías; renombrar una categoría mueve sus gastos con ella.
- **Datos:** exportar e importar CSV (`fecha,categoria,concepto,monto`). Al importar se omiten los gastos repetidos, las categorías nuevas se agregan con presupuesto 0 y las filas con error se reportan con su número de línea.
- **Datos de ejemplo:** el botón del registro inicial (o `?demo` en la URL) carga cuatro meses de gastos ficticios para probar la app sin capturar nada.

| Detalle por categoría | Tendencia | Celular |
|---|---|---|
| ![Tabla por categoría](docs/detalle.jpg) | ![Gasto mensual contra ingreso](docs/tendencia.jpg) | ![Vista en celular](docs/movil.jpg) |

## Stack

HTML, CSS y JavaScript sin framework ni build; [Chart.js](https://www.chartjs.org/) desde CDN. Se publica como sitio estático en Vercel.

```
index.html       páginas: registro inicial, resumen, registro, tendencia, configuración
js/datos.js      funciones puras: fechas locales, escape de HTML, CSV, datos de ejemplo
js/storage.js    lectura y escritura en localStorage
js/charts.js     gráficas
js/app.js        navegación, render y eventos
tests/           pruebas de datos.js con Node
```

## Correrlo

```bash
python -m http.server 8000    # y abre http://localhost:8000
node tests/datos.test.js      # pruebas
```

## Notas de diseño

- Todo texto que escribe el usuario (o que llega en un CSV) se escapa antes de insertarse en la página.
- Las fechas usan la hora local: con `toISOString()` un gasto registrado de noche en México quedaba con fecha del día siguiente.
- Al exportar, los campos que empiezan con `=`, `+`, `-` o `@` llevan un apóstrofo para que Excel no los ejecute como fórmula; al importar se quita.

---

Roberto Estrada · [Portafolio](https://robertoestradah.github.io/Portafolio/) · [GitHub](https://github.com/RobertoEstradah)
