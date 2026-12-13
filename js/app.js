// app.js — FinTrack
// Lógica principal: routing, renderizado, eventos

// ─── Utilidades ─────────────────────────────────────────────
const $ = id => document.getElementById(id);
const fmt = (n, mon = 'MXN') => `$${Number(n).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${mon}`;
const mesActual = () => Datos.mes();
const esc = s => Datos.esc(s);

function toast(msg, tipo = 'success') {
  const el = document.createElement('div');
  el.className = `toast ${tipo}`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

// ─── Routing ────────────────────────────────────────────────
function navigate(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('#main-nav a').forEach(a => {
    a.classList.toggle('active', a.dataset.page === id);
  });
  const pg = $(`page-${id}`);
  if (pg) {
    pg.classList.add('active');
    renderPage(id);
  }
  // Cerrar menú móvil
  $('main-nav').classList.remove('open');
}

function renderPage(id) {
  const cfg = Storage.getConfig();
  if (!cfg) return;
  if (id === 'dashboard') renderDashboard(cfg);
  if (id === 'registro')  renderRegistro(cfg);
  if (id === 'tendencia') renderTendencia(cfg);
  if (id === 'config')    renderConfig(cfg);
}

// ─── ONBOARDING ─────────────────────────────────────────────
function initOnboarding() {
  $('page-onboarding').classList.add('active');
  $('site-header').style.display = 'none'; // ocultar nav en onboarding

  let cats = [
    { nombre: 'Renta/Vivienda', monto: 2000 },
    { nombre: 'Alimentación',   monto: 1500 },
    { nombre: 'Transporte',     monto: 500  },
    { nombre: 'Servicios',      monto: 300  },
    { nombre: 'Ahorro',         monto: 1000 },
    { nombre: 'Variable/Ocio',  monto: 500  },
  ];

  // Listeners en lugar de oninput/onclick en línea: renderCats no era global y el ✕ fallaba
  function renderCats() {
    const cont = $('cats-container');
    cont.innerHTML = '';
    cats.forEach((cat, i) => {
      const row = document.createElement('div');
      row.className = 'cat-row';
      row.innerHTML = `
        <input type="text" value="${esc(cat.nombre)}" placeholder="Nombre categoría" aria-label="Nombre de la categoría" />
        <input type="number" value="${cat.monto}" min="0" placeholder="Monto" aria-label="Presupuesto de la categoría" />
        <button type="button" class="btn-del-cat" aria-label="Quitar categoría">✕</button>
      `;
      const [nombre, monto, quitar] = row.children;
      nombre.addEventListener('input', () => { cat.nombre = nombre.value; });
      monto.addEventListener('input', () => { cat.monto = +monto.value; updateBalance(); });
      quitar.addEventListener('click', () => { cats.splice(i, 1); renderCats(); });
      cont.appendChild(row);
    });
    updateBalance();
  }

  function updateBalance() {
    const ingreso = +($('ob-ingreso').value || 0);
    const totalCats = cats.reduce((s, c) => s + (c.monto || 0), 0);
    const sinAsignar = ingreso - totalCats;
    $('bp-presup').textContent = fmt(totalCats, $('ob-moneda').value);
    $('bp-libre').textContent  = fmt(sinAsignar, $('ob-moneda').value);
    $('bp-libre').style.color  = sinAsignar >= 0 ? 'var(--accent)' : 'var(--danger)';
  }

  $('btn-demo').addEventListener('click', cargarDemo);

  $('ob-ingreso').addEventListener('input', updateBalance);
  $('ob-moneda').addEventListener('change', updateBalance);

  $('btn-add-cat').addEventListener('click', () => {
    cats.push({ nombre: `Categoría ${cats.length + 1}`, monto: 500 });
    renderCats();
  });

  $('ob-form').addEventListener('submit', e => {
    e.preventDefault();
    const nombre = $('ob-nombre').value.trim();
    const ingreso = +$('ob-ingreso').value;
    const moneda  = $('ob-moneda').value;
    if (!nombre) { toast('Ingresa tu nombre', 'error'); return; }
    if (!ingreso || ingreso <= 0) { toast('Ingresa un ingreso válido', 'error'); return; }
    if (!cats.length) { toast('Agrega al menos una categoría', 'error'); return; }

    const cfg = {
      nombre,
      ingreso,
      moneda,
      categorias: Object.fromEntries(cats.filter(c => c.nombre.trim()).map(c => [c.nombre.trim(), c.monto])),
    };
    Storage.saveConfig(cfg);
    $('site-header').style.display = '';
    initApp(cfg);
    toast(`¡Bienvenido, ${nombre}!`);
  });

  renderCats();
}

// ─── DEMO ───────────────────────────────────────────────────
function cargarDemo() {
  const { cfg, gastos } = Datos.demo();
  Storage.deleteAll();
  Storage.saveConfig(cfg);
  Storage.agregarVarios(gastos);
  initApp(cfg);
  toast('Datos de ejemplo cargados');
}

function salirDeDemo() {
  Storage.deleteAll();
  location.href = location.pathname; // sin ?demo, para que no se vuelva a cargar
}

// ─── DASHBOARD ──────────────────────────────────────────────
function renderDashboard(cfg) {
  const meses = Storage.mesesDisponibles();
  const mesActSel = $('mes-select').value || mesActual();

  // Poblar selector
  const sel = $('mes-select');
  const mesOpts = [mesActual(), ...meses.filter(m => m !== mesActual())];
  sel.innerHTML = [...new Set(mesOpts)].map(m => `<option value="${m}" ${m === mesActSel ? 'selected' : ''}>${m}</option>`).join('');

  drawDashboard(cfg, mesActSel);

  sel.onchange = () => drawDashboard(cfg, sel.value);
}

function drawDashboard(cfg, mes) {
  const moneda = cfg.moneda;
  const gastosMes = Storage.gastosPorMes(mes);
  const categorias = Object.keys(cfg.categorias);
  const presupuestos = categorias.map(c => cfg.categorias[c]);
  const reales = categorias.map(c =>
    gastosMes.filter(g => g.categoria === c).reduce((s, g) => s + g.monto, 0)
  );

  const totalGastado  = reales.reduce((s, v) => s + v, 0);
  const totalPresup   = presupuestos.reduce((s, v) => s + v, 0);
  const disponible    = cfg.ingreso - totalGastado;
  const sinAsignar    = cfg.ingreso - totalPresup;

  // Métricas
  $('m-ingreso').textContent    = fmt(cfg.ingreso, moneda);
  $('m-gastado').textContent    = fmt(totalGastado, moneda);
  $('m-disponible').textContent = fmt(disponible, moneda);
  $('m-sinasignar').textContent = fmt(sinAsignar, moneda);
  $('m-pct').textContent        = `${((totalGastado / cfg.ingreso) * 100).toFixed(1)}% del ingreso`;

  // Gráficas
  Charts.barrasAgrupadas('chart-barras', categorias, presupuestos, reales);
  const realesConDatos = reales.map((v, i) => ({ v, c: categorias[i] })).filter(x => x.v > 0);
  if (realesConDatos.length > 0) {
    Charts.dona('chart-dona', realesConDatos.map(x => x.c), realesConDatos.map(x => x.v));
    $('dona-centro').textContent = fmt(totalGastado, moneda);
    $('dona-empty').style.display = 'none';
    $('chart-dona').style.display = '';
  } else {
    $('dona-empty').style.display = '';
    $('chart-dona').style.display = 'none';
  }

  // Tabla
  const tbody = $('tabla-detalle');
  tbody.innerHTML = '';
  categorias.forEach((cat, i) => {
    const presup = presupuestos[i];
    const real   = reales[i];
    const dif    = presup - real;
    const pct    = presup > 0 ? Math.min((real / presup) * 100, 100) : 0;
    const rawPct = presup > 0 ? (real / presup) * 100 : 0;
    // gastar justo el presupuesto (renta, ahorro) no es excederse
    const estado = rawPct > 100 ? 'over' : rawPct >= 80 ? 'warn' : 'ok';
    const label  = rawPct > 100 ? 'EXCEDIDO' : rawPct >= 80 ? 'ALERTA' : 'OK';
    const difColor = dif < 0 ? 'var(--danger)' : 'var(--accent)';

    tbody.innerHTML += `
      <tr>
        <td>${esc(cat)}</td>
        <td class="td-mono">${fmt(presup, moneda)}</td>
        <td class="td-mono">${fmt(real, moneda)}</td>
        <td>
          <div class="progress-wrap">
            <div class="progress-bg"><div class="progress-fill ${estado}" style="width:${pct}%"></div></div>
            <div class="progress-pct">${rawPct.toFixed(0)}%</div>
          </div>
        </td>
        <td class="td-mono" style="color:${difColor}">${fmt(dif, moneda)}</td>
        <td><span class="badge ${estado}">${label}</span></td>
      </tr>`;
  });
}

// ─── REGISTRO ───────────────────────────────────────────────
function renderRegistro(cfg) {
  // Categorías en el select
  const sel = $('reg-categoria');
  sel.innerHTML = Object.keys(cfg.categorias)
    .map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');

  // Fecha por defecto: hoy
  $('reg-fecha').value = Datos.hoy();

  // Últimos registros
  renderUltimosGastos(cfg);

  // Submit
  $('form-registro').onsubmit = e => {
    e.preventDefault();
    const gasto = {
      fecha:     $('reg-fecha').value,
      categoria: $('reg-categoria').value,
      concepto:  $('reg-concepto').value.trim(),
      monto:     +$('reg-monto').value,
    };
    if (!gasto.concepto) { toast('Escribe un concepto', 'error'); return; }
    if (!gasto.monto || gasto.monto <= 0) { toast('Monto inválido', 'error'); return; }
    Storage.agregarGasto(gasto);
    $('reg-concepto').value = '';
    $('reg-monto').value = '';
    renderUltimosGastos(cfg);
    toast(`Gasto registrado: ${gasto.categoria} — $${gasto.monto.toLocaleString('es-MX')}`);
  };
}

function renderUltimosGastos(cfg) {
  const gastos = Storage.getGastos().slice().reverse().slice(0, 20);
  const cont = $('ultimos-gastos');
  if (!gastos.length) {
    cont.innerHTML = '<div class="empty-state"><div class="icon">📭</div>Sin gastos registrados aún.</div>';
    return;
  }
  cont.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Fecha</th><th>Categoría</th><th>Concepto</th>
          <th class="td-right">Monto</th><th></th>
        </tr>
      </thead>
      <tbody>
        ${gastos.map(g => `
          <tr>
            <td style="color:var(--text2);font-size:0.82rem;">${g.fecha}</td>
            <td><span class="badge ok">${esc(g.categoria)}</span></td>
            <td>${esc(g.concepto)}</td>
            <td class="td-mono">${fmt(g.monto, cfg.moneda)}</td>
            <td><button class="btn btn-ghost btn-sm" onclick="eliminarGasto(${Number(g.id)})" aria-label="Eliminar gasto">✕</button></td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

window.eliminarGasto = function(id) {
  Storage.eliminarGasto(id);
  const cfg = Storage.getConfig();
  renderUltimosGastos(cfg);
  toast('Gasto eliminado');
};

// ─── TENDENCIA ──────────────────────────────────────────────
function renderTendencia(cfg) {
  const meses = Storage.mesesDisponibles();
  if (meses.length === 0) {
    $('tendencia-empty').style.display = '';
    $('tendencia-chart-wrap').style.display = 'none';
    return;
  }
  $('tendencia-empty').style.display = 'none';
  $('tendencia-chart-wrap').style.display = '';

  const mesesOrd = [...meses].reverse();
  const totales  = mesesOrd.map(m =>
    Storage.gastosPorMes(m).reduce((s, g) => s + g.monto, 0)
  );
  const etiqueta = m => m === mesActual() ? `${m} (en curso)` : m;
  Charts.linea('chart-linea', mesesOrd.map(etiqueta), totales, cfg.ingreso);

  // Tabla histórica
  const tbody = $('tabla-tendencia');
  tbody.innerHTML = mesesOrd.map(m => {
    const total    = Storage.gastosPorMes(m).reduce((s, g) => s + g.monto, 0);
    const margen   = cfg.ingreso - total;
    const pct      = ((total / cfg.ingreso) * 100).toFixed(1);
    const color    = margen >= 0 ? 'var(--accent)' : 'var(--danger)';
    return `<tr>
      <td>${etiqueta(m)}</td>
      <td class="td-mono">${fmt(cfg.ingreso, cfg.moneda)}</td>
      <td class="td-mono">${fmt(total, cfg.moneda)}</td>
      <td class="td-mono" style="color:${color}">${fmt(margen, cfg.moneda)}</td>
      <td class="td-right" style="color:var(--text2)">${pct}%</td>
    </tr>`;
  }).join('');
}

// ─── CONFIG ─────────────────────────────────────────────────
function renderConfig(cfg) {
  $('cfg-nombre').value  = cfg.nombre;
  $('cfg-ingreso').value = cfg.ingreso;
  $('cfg-moneda').value  = cfg.moneda;

  // Cats editables
  const cont = $('cfg-cats');
  cont.innerHTML = '';
  Object.entries(cfg.categorias).forEach(([cat, val]) => {
    const row = document.createElement('div');
    row.className = 'cat-row';
    row.innerHTML = `
      <input type="text" value="${esc(cat)}" data-old="${esc(cat)}" class="cfg-cat-nombre" aria-label="Nombre de la categoría" />
      <input type="number" value="${Number(val)}" class="cfg-cat-monto" aria-label="Presupuesto de la categoría" />
      <button class="btn-del-cat" onclick="this.closest('.cat-row').remove()">✕</button>`;
    cont.appendChild(row);
  });

  $('cfg-add-cat').onclick = () => {
    const row = document.createElement('div');
    row.className = 'cat-row';
    row.innerHTML = `
      <input type="text" placeholder="Nueva categoría" class="cfg-cat-nombre" data-old="" />
      <input type="number" value="500" class="cfg-cat-monto" />
      <button class="btn-del-cat" onclick="this.closest('.cat-row').remove()">✕</button>`;
    cont.appendChild(row);
  };

  $('cfg-form').onsubmit = e => {
    e.preventDefault();
    const nuevoCfg = {
      nombre:  $('cfg-nombre').value.trim(),
      ingreso: +$('cfg-ingreso').value,
      moneda:  $('cfg-moneda').value,
      categorias: {},
    };
    const renombres = [];
    document.querySelectorAll('#cfg-cats .cat-row').forEach(row => {
      const input  = row.querySelector('.cfg-cat-nombre');
      const nombre = input.value.trim();
      const monto  = +row.querySelector('.cfg-cat-monto').value;
      if (!nombre) return;
      nuevoCfg.categorias[nombre] = monto;
      if (input.dataset.old && input.dataset.old !== nombre) renombres.push([input.dataset.old, nombre]);
    });
    if (cfg.demo) nuevoCfg.demo = true;
    // los gastos guardan el nombre de la categoría: al renombrarla se mueven con ella
    renombres.forEach(([vieja, nueva]) => Storage.renombrarCategoria(vieja, nueva));
    Storage.saveConfig(nuevoCfg);
    renderConfig(nuevoCfg);
    // Actualizar header con nuevo nombre
    $('header-nombre').textContent = nuevoCfg.nombre;
    toast('Configuración guardada');
  };

  // Exportar e importar CSV
  $('btn-exportar').onclick = () => {
    const gastos = Storage.getGastos().slice().sort((a, b) => a.fecha.localeCompare(b.fecha));
    if (!gastos.length) { toast('No hay gastos para exportar', 'error'); return; }
    const url = URL.createObjectURL(new Blob(['\uFEFF' + Datos.aCSV(gastos)], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `fintrack-gastos-${Datos.hoy()}.csv` });
    a.click();
    URL.revokeObjectURL(url);
    toast(`${gastos.length} gastos exportados`);
  };

  $('input-importar').onchange = async e => {
    const archivo = e.target.files[0];
    e.target.value = '';
    if (!archivo) return;
    if (archivo.size > 2_000_000) { toast('El archivo pesa más de 2 MB', 'error'); return; }
    const { gastos, errores } = Datos.deCSV(await archivo.text());
    const existentes = new Set(Storage.getGastos().map(g => Datos.clave(g)));
    const nuevos = gastos.filter(g => !existentes.has(Datos.clave(g)));
    const cfgAct = Storage.getConfig();
    const catsNuevas = [...new Set(nuevos.map(g => g.categoria))].filter(c => !(c in cfgAct.categorias));
    catsNuevas.forEach(c => { cfgAct.categorias[c] = 0; });
    if (catsNuevas.length) Storage.saveConfig(cfgAct);
    if (nuevos.length) Storage.agregarVarios(nuevos);

    const n = (k, uno, varios) => `${k} ${k === 1 ? uno : varios}`;
    const partes = [n(nuevos.length, 'gasto importado', 'gastos importados')];
    if (gastos.length > nuevos.length) partes.push(n(gastos.length - nuevos.length, 'repetido omitido', 'repetidos omitidos'));
    if (catsNuevas.length) partes.push(`categorías nuevas con presupuesto 0: ${catsNuevas.join(', ')}`);
    $('importar-resultado').textContent = partes.join(' · ') + (errores.length ? `\n${n(errores.length, 'fila', 'filas')} con error:\n${errores.slice(0, 5).join('\n')}` : '');
    toast(partes[0], nuevos.length ? 'success' : 'error');
    renderConfig(Storage.getConfig());
  };

  // Reiniciar gastos
  $('btn-reiniciar').onclick = () => {
    if ($('reiniciar-confirm').value === 'CONFIRMAR') {
      Storage.reiniciarGastos();
      $('reiniciar-confirm').value = '';
      toast('Gastos reiniciados');
    } else {
      toast('Escribe exactamente CONFIRMAR', 'error');
    }
  };

  // Borrar todo
  $('btn-borrar-todo').onclick = () => {
    if ($('borrar-confirm').value === 'BORRAR TODO') {
      Storage.deleteAll();
      location.reload();
    } else {
      toast('Escribe exactamente BORRAR TODO', 'error');
    }
  };
}

// ─── INIT APP ───────────────────────────────────────────────
function initApp(cfg) {
  $('page-onboarding').classList.remove('active');
  $('site-header').style.display = '';

  // Nombre en header
  $('header-nombre').textContent = cfg.nombre;
  $('demo-banner').hidden = !cfg.demo;
  $('btn-salir-demo').onclick = salirDeDemo;

  // Nav links (onclick: initApp puede correr dos veces si se carga la demo desde el registro inicial)
  document.querySelectorAll('#main-nav a[data-page]').forEach(a => {
    a.onclick = e => {
      e.preventDefault();
      navigate(a.dataset.page);
    };
  });

  // Hamburger
  $('menu-toggle').onclick = () => {
    const abierto = $('main-nav').classList.toggle('open');
    $('menu-toggle').setAttribute('aria-expanded', abierto);
  };

  // Header scroll effect
  window.onscroll = () => {
    $('site-header').classList.toggle('scrolled', window.scrollY > 10);
  };

  navigate('dashboard');
}

// ─── BOOT ───────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const cfg = Storage.getConfig();
  if (cfg) {
    initApp(cfg);
  } else if (new URLSearchParams(location.search).has('demo')) {
    cargarDemo(); // enlace desde el portafolio: entra directo con datos de ejemplo
  } else {
    initOnboarding();
  }
});
