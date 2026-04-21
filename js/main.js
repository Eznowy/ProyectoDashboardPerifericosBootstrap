const ANALYTICS_API = 'http://localhost:8104';
//const ACCESS_API = 'http://localhost:8103';
const REFRESH_INTERVAL = 15000;

let charts = {};

async function fetchAPI(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error(`Error: ${url}`, error);
    return null;
  }
}

async function checkHealth() {
  const health = await fetchAPI(`${ACCESS_API}/api/health`);
  const badge = document.getElementById('healthBadge');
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
    document.getElementById('kpiTotal').textContent = data.total || 0;
    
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
    const dias = Object.keys(data.dias).sort().slice(-7);
    const valores = dias.map(d => data.dias[d]);
    
    const ultimoDia = dias[dias.length - 1];
    document.getElementById('kpiAccesosHoy').textContent = data.dias[ultimoDia] || 0;
    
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
        backgroundColor: 'rgba(79, 70, 229, 0.7)',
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
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 5,
        pointBackgroundColor: '#22c55e'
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
      cutout: '60%',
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
          'rgba(79, 70, 229, 0.5)',
          'rgba(34, 197, 94, 0.5)',
          'rgba(14, 165, 233, 0.5)',
          'rgba(245, 158, 11, 0.5)',
          'rgba(239, 68, 68, 0.5)',
          'rgba(100, 116, 139, 0.5)',
          'rgba(168, 85, 247, 0.5)'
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
        label: 'Métricas',
        data: [tasaReconocimiento, tasaIntrusos, data.total || 0, 85, 90],
        backgroundColor: 'rgba(79, 70, 229, 0.2)',
        borderColor: '#4f46e5',
        borderWidth: 2,
        pointBackgroundColor: '#4f46e5'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        r: {
          beginAtZero: true,
          max: 100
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
    return `
      <tr>
        <td>${index + 1}</td>
        <td><span class="badge bg-primary">${nombre}</span></td>
        <td>${count}</td>
        <td>
          <div class="progress" style="height: 8px; width: 80px;">
            <div class="progress-bar bg-success" style="width: ${porcentaje}%"></div>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function updateTimestamp() {
  const now = new Date();
  const time = now.toLocaleString('es-PE', { 
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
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
  loadAllData();
  setInterval(loadAllData, REFRESH_INTERVAL);
  
  document.getElementById('refreshBtn').addEventListener('click', () => {
    loadAllData();
  });
});