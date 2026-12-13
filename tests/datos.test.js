// node tests/datos.test.js
const assert = require('node:assert/strict');
const Datos = require('../js/datos.js');

// fecha local, no UTC: 23:30 del 31 de mayo sigue siendo 31 de mayo
assert.equal(Datos.hoy(new Date(2026, 4, 31, 23, 30)), '2026-05-31');
assert.equal(Datos.mes(new Date(2026, 4, 31, 23, 30)), '2026-05');

assert.equal(Datos.esc('<img src=x onerror="a()">'), '&lt;img src=x onerror=&quot;a()&quot;&gt;');

// ida y vuelta con comas, comillas, saltos de línea y algo que Excel leería como fórmula
const gastos = [
  { fecha: '2026-05-03', categoria: 'Alimentación', concepto: 'Mercado, frutas y "verduras"', monto: 812.5 },
  { fecha: '2026-05-04', categoria: 'Ocio', concepto: 'línea 1\nlínea 2', monto: 200 },
  { fecha: '2026-05-05', categoria: 'Ocio', concepto: '=HYPERLINK("x")', monto: 1 },
];
const csv = Datos.aCSV(gastos);
assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
assert.deepEqual(Datos.deCSV(csv), { gastos, errores: [] });

// columnas en otro orden, BOM, acentos en el encabezado, montos con $ y separador de miles
const ajeno = '﻿Monto,Fecha,Categoría,Concepto\n"$1,250.00",2026-06-01,Renta,Junio\n';
assert.deepEqual(Datos.deCSV(ajeno).gastos, [{ fecha: '2026-06-01', categoria: 'Renta', concepto: 'Junio', monto: 1250 }]);

// filas malas se reportan con su línea y no se importan
const malo = 'fecha,categoria,concepto,monto\n2026-02-30,Renta,x,10\n2026-03-01,,x,10\n2026-03-01,Renta,x,-5\n2026-03-01,Renta,ok,5\n';
const r = Datos.deCSV(malo);
assert.equal(r.gastos.length, 1);
assert.deepEqual(r.errores.map(e => e.split(':')[0]), ['línea 2', 'línea 3', 'línea 4']);
assert.match(Datos.deCSV('a,b\n1,2').errores[0], /faltan columnas/);

// demo: mismo resultado siempre, 4 meses, nada después de hoy, un mes con Ocio excedido
const hoy = new Date(2026, 11, 13);
const d1 = Datos.demo(hoy), d2 = Datos.demo(hoy);
assert.deepEqual(d1, d2);
const meses = [...new Set(d1.gastos.map(g => g.fecha.slice(0, 7)))];
assert.deepEqual(meses, ['2026-09', '2026-10', '2026-11', '2026-12']);
assert.ok(d1.gastos.every(g => g.fecha <= '2026-12-13' && Object.hasOwn(d1.cfg.categorias, g.categoria)));
const ocio = m => d1.gastos.filter(g => g.categoria === 'Ocio' && g.fecha.startsWith(m)).reduce((s, g) => s + g.monto, 0);
assert.ok(ocio('2026-11') > d1.cfg.categorias.Ocio && ocio('2026-10') < d1.cfg.categorias.Ocio);

console.log('ok: datos.test.js');
