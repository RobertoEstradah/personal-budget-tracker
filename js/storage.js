// storage.js — FinTrack
// Toda la persistencia vía localStorage

const KEYS = {
  CONFIG:  'fintrack_config',
  GASTOS:  'fintrack_gastos',
};

const Storage = {
  // CONFIG
  getConfig() {
    const raw = localStorage.getItem(KEYS.CONFIG);
    return raw ? JSON.parse(raw) : null;
  },
  saveConfig(cfg) {
    localStorage.setItem(KEYS.CONFIG, JSON.stringify(cfg));
  },
  deleteConfig() {
    localStorage.removeItem(KEYS.CONFIG);
  },

  // GASTOS
  getGastos() {
    const raw = localStorage.getItem(KEYS.GASTOS);
    return raw ? JSON.parse(raw) : [];
  },
  saveGastos(gastos) {
    localStorage.setItem(KEYS.GASTOS, JSON.stringify(gastos));
  },
  agregarGasto(gasto) {
    return this.agregarVarios([gasto])[0];
  },
  // ids consecutivos: con Date.now() dos gastos importados en el mismo milisegundo chocaban
  agregarVarios(nuevos) {
    const gastos = this.getGastos();
    let id = gastos.reduce((m, g) => Math.max(m, g.id || 0), 0);
    nuevos.forEach(g => { g.id = ++id; gastos.push(g); });
    this.saveGastos(gastos);
    return nuevos;
  },
  renombrarCategoria(vieja, nueva) {
    this.saveGastos(this.getGastos().map(g => g.categoria === vieja ? { ...g, categoria: nueva } : g));
  },
  eliminarGasto(id) {
    const gastos = this.getGastos().filter(g => g.id !== id);
    this.saveGastos(gastos);
  },
  reiniciarGastos() {
    localStorage.removeItem(KEYS.GASTOS);
  },
  deleteAll() {
    localStorage.removeItem(KEYS.CONFIG);
    localStorage.removeItem(KEYS.GASTOS);
  },

  // HELPERS
  gastosPorMes(mes) {
    // mes: "2026-05"
    return this.getGastos().filter(g => g.fecha.startsWith(mes));
  },
  mesesDisponibles() {
    const gastos = this.getGastos();
    const set = new Set(gastos.map(g => g.fecha.slice(0, 7)));
    return [...set].sort().reverse();
  },
};
