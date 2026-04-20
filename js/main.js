const ANALYTICS_API = 'http://localhost:8104';
const ACCESS_API = 'http://localhost:8103';
const REFRESH_INTERVAL = 15000;
const USE_MOCK_DATA = true;

let charts = {};

const MOCK_DATA = {
  'resumen-general': {
    total: 1247,
    tasa_reconocimiento: 0.85,
    tasa_intrusos: 0.15
  },
  'actividad-diaria': {
    dias: {
      '2026-04-14': 145,
      '2026-04-15': 189,
      '2026-04-16': 210,
      '2026-04-17': 178,
      '2026-04-18': 225,
      '2026-04-19': 198,
      '2026-04-20': 102
    }
  },
  'horas-pico': {
    horas: {
      '6': 12,
      '7': 28,
      '8': 67,
      '9': 89,
      '10': 102,
      '11': 95,
      '12': 78,
      '13': 65,
      '14': 88,
      '15': 112,
      '16': 98,
      '17': 76,
      '18': 54,
      '19': 32,
      '20': 18
    }
  },
  'usuarios-top': {
    usuarios: {
      'Juan Pérez': 89,
      'María García': 76,
      'Carlos López': 65,
      'Ana Martínez': 54,
      'Pedro Sánchez': 43,
      'Laura Rodríguez': 38,
      'Jorge Torres': 29,
      'Sofia Vargas': 24
    }
  }
};

async function fetchAPI(url) {
  if (USE_MOCK_DATA) {
    console.log('📊 Usando datos ficticios');
    return getMockData(url);
  }
  
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch (error) {
    console.warn(`API no disponible, usando datos ficticios: ${url}`);
    return getMockData(url);
  }
}

function getMockData(url) {
  if (url.includes('resumen-general')) return MOCK_DATA['resumen-general'];
  if (url.includes('actividad-diaria')) return MOCK_DATA['actividad-diaria'];
  if (url.includes('horas-pico')) return MOCK_DATA['horas-pico'];
  if (url.includes('usuarios-top')) return MOCK_DATA['usuarios-top'];
  return null;
}

async function checkHealth() {
  const badge = document.getElementById('healthBadge');
  if (USE_MOCK_DATA) {
    badge.className = 'badge bg-info me-3';
    badge.innerHTML = '<i class="bi bi-circle-fill me-1"></i> Modo Demo';
    return;
  }
  
  const health = await fetchAPI(`${ACCESS_API}/api/health`);
  if (health) {
    badge.className = 'badge bg-success me-3';
    badge.innerHTML = '<i class="bi bi-circle-fill me-1"></i> Online';
  } else {
    badge.className = 'badge bg-danger me-3';
    badge.innerHTML = '<i class="bi bi-circle-fill me-1"></i> Offline';
  }
}

async function loadResumenGeneral() {
  const data = await fetchAPI(`${ANALYTICS_API}/kpi/resumen-general`);
  if (data) {
    document.getElementById('kpiTotal').textContent = data.total?.toLocaleString() || '0';
    
    const tasaReconocimiento = (data.tasa_reconocimiento || 0) * 100;
    const tasaIntrusos = (data.tasa_intrusos || 0) * 100;
    
    document.getElementById('kpiTasaReconocimiento').textContent = `${tasaReconocimiento.toFixed(1)}%`;
    document.getElementById('kpiTasaIntrusos').textContent = `${tasaIntrusos.toFixed(1)}%`;
    
    document.getElementById('progressReconocimiento').style.width = `${tasaReconocimiento}%`;
    document.getElementById('progressIntrusos').style.width = `${tasaIntrusos}%`;
    
    updateDonutChart(tasaReconocimiento, tasaIntrusos);
    updateRadarChart(data);
  }
}

async function loadActividadDiaria() {
  const data = await fetchAPI(`${ANALYTICS_API}/kpi/actividad-diaria`);
  if (data && data.dias) {
    const dias = Object.keys(data.dias).sort();
    const valores = dias.map(d => data.dias[d]);
    
    const ultimoDia = dias[dias.length - 1];
    document.getElementById('kpiAccesosHoy').textContent = data.dias[ultimoDia]?.toLocaleString() || '0';
    
    updateLineChart(dias, valores);
    updatePolarChart(dias, valores);
  }
}

async function loadHorasPico() {
  const data = await fetchAPI(`${ANALYTICS_API}/kpi/horas-pico`);
  if (data && data.horas) {
    const horas = Object.keys(data.horas).sort();
    const valores = horas.map(h => data.horas[h]);
    const labels = horas.map(h => `${h}:00`);
    
    updateColumnChart(labels, valores);
  }
}

async function loadUsuariosTop() {
  const data = await fetchAPI(`${ANALYTICS_API}/kpi/usuarios-top`);
  if (data && data.usuarios) {
    const usuarios = Object.entries(data.usuarios)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    
    const nombres = usuarios.map(u => u[0]);
    const accesos = usuarios.map(u => u[1]);
    
    updatePieChart(nombres, accesos);
    updateUsuariosTable(usuarios);
  }
}

function updateColumnChart(labels, data) {
  const ctx = document.getElementById('chartColumnHorasPico').getContext('2d');
  if (charts.column) charts.column.destroy();
  
  charts.column = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Accesos por Hora',
        data: data,
        backgroundColor: labels.map((_, i) => `hsl(${220 + i * 15}, 70%, 60%)`),
        borderColor: '#4f46e5',
        borderWidth: 1,
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true }
      }
    }
  });
}

function updateLineChart(labels, data) {
  const ctx = document.getElementById('chartLineActividad').getContext('2d');
  if (charts.line) charts.line.destroy();
  
  charts.line = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Accesos por Día',
        data: data,
        borderColor: '#22c55e',
        backgroundColor: 'rgba(34, 197, 94, 0.15)',
        fill: true,
        tension: 0.4,
        pointRadius: 6,
        pointBackgroundColor: '#22c55e',
        pointBorderColor: '#fff',
        pointBorderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true }
      }
    }
  });
}

function updateDonutChart(reconocimiento, intrusos) {
  const ctx = document.getElementById('chartDonutDistribucion').getContext('2d');
  if (charts.donut) charts.donut.destroy();
  
  charts.donut = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Reconocidos', 'Intrusos'],
      datasets: [{
        data: [reconocimiento, intrusos],
        backgroundColor: ['#22c55e', '#ef4444'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '65%',
      plugins: {
        legend: { position: 'bottom' }
      }
    }
  });
}

function updatePieChart(labels, data) {
  const ctx = document.getElementById('chartPieUsuarios').getContext('2d');
  if (charts.pie) charts.pie.destroy();
  
  charts.pie = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: [
          '#4f46e5', '#22c55e', '#0ea5e9', '#f59e0b', '#ef4444'
        ],
        borderWidth: 2,
        borderColor: '#fff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom' }
      }
    }
  });
}

function updatePolarChart(labels, data) {
  const ctx = document.getElementById('chartPolarActividad').getContext('2d');
  if (charts.polar) charts.polar.destroy();
  
  charts.polar = new Chart(ctx, {
    type: 'polarArea',
    data: {
      labels: labels,
      datasets: [{
        label: 'Actividad',
        data: data,
        backgroundColor: [
          'rgba(79, 70, 229, 0.6)',
          'rgba(34, 197, 94, 0.6)',
          'rgba(14, 165, 233, 0.6)',
          'rgba(245, 158, 11, 0.6)',
          'rgba(239, 68, 68, 0.6)',
          'rgba(100, 116, 139, 0.6)',
          'rgba(168, 85, 247, 0.6)'
        ],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom' }
      }
    }
  });
}

function updateRadarChart(data) {
  const ctx = document.getElementById('chartRadarMetricas').getContext('2d');
  if (charts.radar) charts.radar.destroy();
  
  const tasaReconocimiento = (data.tasa_reconocimiento || 0) * 100;
  const tasaIntrusos = (data.tasa_intrusos || 0) * 100;
  
  charts.radar = new Chart(ctx, {
    type: 'radar',
    data: {
      labels: ['Reconocimiento', 'Intrusos', 'Accesos', 'Tiempo Real', 'Eficiencia'],
      datasets: [{
        label: 'Métricas del Sistema',
        data: [tasaReconocimiento, tasaIntrusos, 75, 88, 92],
        backgroundColor: 'rgba(79, 70, 229, 0.25)',
        borderColor: '#4f46e5',
        borderWidth: 2,
        pointBackgroundColor: '#4f46e5',
        pointRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        r: {
          beginAtZero: true,
          max: 100,
          ticks: {
            stepSize: 20
          }
        }
      }
    }
  });
}

function updateUsuariosTable(usuarios) {
  const maxAccesos = usuarios[0]?.[1] || 1;
  const tbody = document.querySelector('#usuariosTable tbody');
  
  tbody.innerHTML = usuarios.map(([nombre, count], index) => {
    const porcentaje = ((count / maxAccesos) * 100).toFixed(1);
    const colors = ['bg-primary', 'bg-success', 'bg-info', 'bg-warning', 'bg-danger'];
    return `
      <tr>
        <td>${index + 1}</td>
        <td><span class="badge ${colors[index % colors.length]}">${nombre}</span></td>
        <td><strong>${count}</strong></td>
        <td>
          <div class="d-flex align-items-center">
            <div class="progress flex-grow-1 me-2" style="height: 10px; width: 100px;">
              <div class="progress-bar bg-success" style="width: ${porcentaje}%"></div>
          </div>
          <small class="text-muted">${porcentaje}%</small>
        </td>
      </tr>
    `;
  }).join('');
}

function updateTimestamp() {
  const now = new Date();
  const time = now.toLocaleString('es-PE', { 
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  document.getElementById('lastUpdate').textContent = `Actualizado: ${time}`;
}

async function loadAllData() {
  await Promise.all([
    loadResumenGeneral(),
    loadActividadDiaria(),
    loadHorasPico(),
    loadUsuariosTop(),
    checkHealth()
  ]);
  updateTimestamp();
}

document.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 Dashboard PDP - Cargando datos de ejemplo...');
  loadAllData();
  
  if (!USE_MOCK_DATA) {
    setInterval(loadAllData, REFRESH_INTERVAL);
  }
  
  document.getElementById('refreshBtn').addEventListener('click', () => {
    loadAllData();
  });
});