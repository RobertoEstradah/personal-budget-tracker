// charts.js — FinTrack
// Todas las gráficas usando Chart.js

const PALETA = [
  '#5DCAA5','#7C6FCD','#E8734A','#4A9EE8',
  '#1D9E75','#D4537E','#BA7517','#639922',
  '#3C3489','#888780','#E24B4A','#0F6E56',
];

const Charts = {
  _instancias: {},

  _destruir(id) {
    if (this._instancias[id]) {
      this._instancias[id].destroy();
      delete this._instancias[id];
    }
  },

  colores(cats) {
    return cats.map((_, i) => PALETA[i % PALETA.length]);
  },

  barrasAgrupadas(canvasId, categorias, presupuestos, reales) {
    this._destruir(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');
    const cols = this.colores(categorias);
    this._instancias[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: categorias,
        datasets: [
          {
            label: 'Presupuesto',
            data: presupuestos,
            backgroundColor: 'rgba(200,200,200,0.35)',
            borderColor: 'rgba(200,200,200,0.6)',
            borderWidth: 1,
            borderRadius: 4,
          },
          {
            label: 'Real',
            data: reales,
            backgroundColor: cols,
            borderWidth: 0,
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { color: '#aaa', font: { family: 'Sora' } } },
          tooltip: {
            callbacks: {
              label: ctx => ` $${ctx.parsed.y.toLocaleString('es-MX', {minimumFractionDigits:2})}`,
            },
          },
        },
        scales: {
          x: { ticks: { color: '#888', font: { family: 'Sora', size: 11 } }, grid: { display: false } },
          y: {
            ticks: {
              color: '#888',
              font: { family: 'Sora', size: 11 },
              callback: v => `$${v.toLocaleString('es-MX')}`,
            },
            grid: { color: 'rgba(255,255,255,0.05)' },
          },
        },
      },
    });
  },

  dona(canvasId, categorias, valores) {
    this._destruir(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');
    const cols = this.colores(categorias);
    this._instancias[canvasId] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: categorias,
        datasets: [{
          data: valores,
          backgroundColor: cols,
          borderWidth: 2,
          borderColor: '#13131a',
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: { position: 'bottom', labels: { color: '#aaa', font: { family: 'Sora', size: 11 }, padding: 12 } },
          tooltip: {
            callbacks: {
              label: ctx => ` $${ctx.parsed.toLocaleString('es-MX', {minimumFractionDigits:2})}`,
            },
          },
        },
      },
    });
  },

  linea(canvasId, meses, totales, ingreso) {
    this._destruir(canvasId);
    const ctx = document.getElementById(canvasId).getContext('2d');
    this._instancias[canvasId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels: meses,
        datasets: [
          {
            label: 'Gasto real',
            data: totales,
            borderColor: '#7C6FCD',
            backgroundColor: 'rgba(124,111,205,0.12)',
            fill: true,
            tension: 0.35,
            pointBackgroundColor: '#7C6FCD',
            pointRadius: 5,
            borderWidth: 2.5,
          },
          {
            label: 'Ingreso',
            data: meses.map(() => ingreso),
            borderColor: '#5DCAA5',
            borderDash: [6, 3],
            borderWidth: 1.5,
            pointRadius: 0,
            fill: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { color: '#aaa', font: { family: 'Sora' } } },
          tooltip: {
            callbacks: {
              label: ctx => ` $${ctx.parsed.y.toLocaleString('es-MX', {minimumFractionDigits:2})}`,
            },
          },
        },
        scales: {
          x: { ticks: { color: '#888', font: { family: 'Sora' } }, grid: { display: false } },
          y: {
            beginAtZero: true,  // con área rellena, un eje recortado exagera las diferencias
            ticks: { color: '#888', font: { family: 'Sora' }, callback: v => `$${v.toLocaleString('es-MX')}` },
            grid: { color: 'rgba(255,255,255,0.05)' },
          },
        },
      },
    });
  },
};
