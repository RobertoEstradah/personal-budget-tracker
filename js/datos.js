// datos.js — FinTrack
// Funciones puras (sin DOM): fechas locales, escape de HTML, CSV y datos de ejemplo.
// Se prueban con: node tests/datos.test.js

const Datos = {
  // Fecha local YYYY-MM-DD (toISOString usa UTC: en México, de noche, daría el día siguiente)
  hoy(d = new Date()) {
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  },
  mes(d = new Date()) {
    return this.hoy(d).slice(0, 7);
  },

  // Todo texto del usuario pasa por aquí antes de ir a innerHTML
  esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },

  // ─── CSV ──────────────────────────────────────────────────
  COLUMNAS: ['fecha', 'categoria', 'concepto', 'monto'],

  aCSV(gastos) {
    const campo = v => {
      let s = String(v);
      if (/^[=+\-@]/.test(s)) s = `'${s}`; // evita que Excel lo ejecute como fórmula
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const filas = gastos.map(g => [g.fecha, campo(g.categoria), campo(g.concepto), g.monto.toFixed(2)].join(','));
    return [this.COLUMNAS.join(','), ...filas].join('\r\n') + '\r\n';
  },

  // RFC 4180: comillas dobles, comas y saltos de línea dentro de comillas
  _filas(texto) {
    const filas = [];
    let fila = [], campo = '', comillas = false;
    for (let i = 0; i < texto.length; i++) {
      const c = texto[i];
      if (comillas) {
        if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
        else if (c === '"') comillas = false;
        else campo += c;
      } else if (c === '"') comillas = true;
      else if (c === ',') { fila.push(campo); campo = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && texto[i + 1] === '\n') i++;
        fila.push(campo); filas.push(fila); fila = []; campo = '';
      } else campo += c;
    }
    if (campo !== '' || fila.length) { fila.push(campo); filas.push(fila); }
    return filas.filter(f => f.some(v => v.trim() !== ''));
  },

  // Devuelve { gastos, errores }; errores = ["línea 3: monto inválido", ...]
  deCSV(texto) {
    const filas = this._filas(texto.replace(/^﻿/, ''));
    if (!filas.length) return { gastos: [], errores: ['el archivo está vacío'] };
    const encabezado = filas[0].map(h => h.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''));
    const idx = Object.fromEntries(this.COLUMNAS.map(c => [c, encabezado.indexOf(c)]));
    const faltan = this.COLUMNAS.filter(c => idx[c] < 0);
    if (faltan.length) return { gastos: [], errores: [`faltan columnas: ${faltan.join(', ')}`] };

    const gastos = [], errores = [];
    filas.slice(1).forEach((f, i) => {
      const linea = i + 2;
      const fecha = (f[idx.fecha] || '').trim();
      const categoria = (f[idx.categoria] || '').trim().replace(/^'(?=[=+\-@])/, '');
      const concepto = (f[idx.concepto] || '').trim().replace(/^'(?=[=+\-@])/, '');
      const monto = Number((f[idx.monto] || '').replace(/[$,\s]/g, ''));
      const d = new Date(`${fecha}T00:00:00`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || isNaN(d) || this.hoy(d) !== fecha) errores.push(`línea ${linea}: fecha inválida «${fecha}» (usa AAAA-MM-DD)`);
      else if (!categoria) errores.push(`línea ${linea}: sin categoría`);
      else if (!(monto > 0)) errores.push(`línea ${linea}: monto inválido «${f[idx.monto] || ''}»`);
      else gastos.push({ fecha, categoria, concepto, monto: Math.round(monto * 100) / 100 });
    });
    return { gastos, errores };
  },

  clave(g) {
    return `${g.fecha}|${g.categoria}|${g.concepto}|${g.monto.toFixed(2)}`;
  },

  // ─── Datos de ejemplo ─────────────────────────────────────
  // 3 meses completos + el mes actual hasta hoy. Semilla fija: siempre los mismos montos.
  demo(hoyFecha = new Date()) {
    let semilla = 7;
    const azar = () => { // mulberry32
      semilla = (semilla + 0x6D2B79F5) | 0;
      let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const entre = (a, b) => Math.round((a + azar() * (b - a)) / 10) * 10;
    const cfg = {
      nombre: 'Demo', ingreso: 22000, moneda: 'MXN', demo: true,
      categorias: { 'Renta/Vivienda': 7000, 'Alimentación': 4200, 'Transporte': 1800, 'Servicios': 1400, 'Ahorro': 3000, 'Ocio': 1600 },
    };
    const gastos = [];
    for (let k = 3; k >= 0; k--) {
      const inicio = new Date(hoyFecha.getFullYear(), hoyFecha.getMonth() - k, 1);
      const diasMes = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0).getDate();
      const ultimoDia = k === 0 ? hoyFecha.getDate() : diasMes;
      const add = (dia, categoria, concepto, monto) => {
        if (dia <= ultimoDia) gastos.push({ fecha: this.hoy(new Date(inicio.getFullYear(), inicio.getMonth(), dia)), categoria, concepto, monto });
      };
      add(1, 'Renta/Vivienda', 'Renta', 7000);
      add(2, 'Ahorro', 'Transferencia a ahorro', 3000);
      add(5, 'Servicios', 'Luz', entre(280, 420));
      add(8, 'Servicios', 'Internet', 549);
      add(12, 'Servicios', 'Agua', entre(150, 230));
      add(15, 'Servicios', 'Celular', 299);
      for (const dia of [3, 10, 17, 24]) add(dia, 'Alimentación', 'Mercado semanal', entre(750, 1050));
      for (const dia of [6, 13, 20, 27]) add(dia, 'Alimentación', 'Comida fuera', entre(160, 320));
      for (const dia of [4, 11, 18, 25]) add(dia, 'Transporte', 'Gasolina', entre(350, 480));
      add(9, 'Ocio', 'Cine', entre(180, 260));
      add(19, 'Ocio', 'Cena con amigos', entre(450, 700));
      add(26, 'Ocio', k === 1 ? 'Concierto' : 'Streaming', k === 1 ? 1350 : 219); // un mes se pasa del presupuesto
    }
    return { cfg, gastos };
  },
};

if (typeof module !== 'undefined') module.exports = Datos;
