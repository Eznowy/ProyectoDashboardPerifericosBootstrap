const ACCESS_API = 'http://localhost:8103';
const ANALYTICS_API = 'http://localhost:8104';
const REFRESH_INTERVAL = 10000;

let chartHorasPico = null;
let chartActividadDiaria = null;

async function fetchAPI(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error(`Error fetching ${url}:`, error);
    return null;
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
  }
}

async function loadHorasPico() {
  const data = await fetchAPI(`${ANALYTICS_API}/kpi/horas-pico`);
  if (data && data.horas) {
    const horas = Object.keys(data.horas).sort();
    const valores = horas.map(h => data.horas[h]);
    
    document.getElementById('horasPicoList').innerHTML = horas.map(h => 
      `<span class="badge bg-primary me-1">${h}:00 - ${data.horas[h]}</span>`
    ).join('');
    
    if (chartHorasPico) chartHorasPico.destroy();
    
    const ctx = document.getElementById('chartHorasPico').getContext('2d');
    chartHorasPico = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: horas.map(h => `${h}:00`),
        datasets: [{
          label: 'Accesos',
          data: valores,
          backgroundColor: 'rgba(13, 110, 253, 0.7)',
          borderColor: 'rgba(13, 110, 253, 1)',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  }
}

async function loadUsuariosTop() {
  const data = await fetchAPI(`${ANALYTICS_API}/kpi/usuarios-top`);
  if (data && data.usuarios) {
    const usuarios = Object.entries(data.usuarios)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    
    const maxAccesos = usuarios[0]?.[1] || 1;
    const tbody = document.querySelector('#usuariosTopTable tbody');
    tbody.innerHTML = usuarios.map(([nombre, count]) => {
      const porcentaje = (count / maxAccesos) * 100;
      return `
        <tr>
          <td>${nombre}</td>
          <td>${count}</td>
          <td>
            <div class="progress" style="height: 8px; width: 100px;">
              <div class="progress-bar bg-success" style="width: ${porcentaje}%"></div>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }
}

async function loadActividadDiaria() {
  const data = await fetchAPI(`${ANALYTICS_API}/kpi/actividad-diaria`);
  if (data && data.dias) {
    const dias = Object.keys(data.dias).sort();
    const valores = dias.map(d => data.dias[d]);
    
    if (chartActividadDiaria) chartActividadDiaria.destroy();
    
    const ctx = document.getElementById('chartActividadDiaria').getContext('2d');
    chartActividadDiaria = new Chart(ctx, {
      type: 'line',
      data: {
        labels: dias,
        datasets: [{
          label: 'Accesos',
          data: valores,
          borderColor: 'rgba(25, 135, 84, 1)',
          backgroundColor: 'rgba(25, 135, 84, 0.1)',
          fill: true,
          tension: 0.3
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  }
}

async function checkHealth() {
  const gatewayOk = await fetchAPI(`${ACCESS_API}/api/health`);
  const badge = document.getElementById('healthBadge');
  
  if (gatewayOk) {
    badge.className = 'badge bg-success me-3';
    badge.innerHTML = '<i class="bi bi-circle-fill me-1"></i> Sistema Activo';
  } else {
    badge.className = 'badge bg-danger me-3';
    badge.innerHTML = '<i class="bi bi-circle-fill me-1"></i> Sin Conexión';
  }
}

function updateLastUpdate() {
  const now = new Date();
  const time = now.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  document.getElementById('lastUpdate').textContent = time;
  document.getElementById('loadingIndicator').style.display = 'none';
}

async function loadAllData() {
  document.getElementById('loadingIndicator').style.display = 'inline';
  
  await Promise.all([
    loadResumenGeneral(),
    loadHorasPico(),
    loadUsuariosTop(),
    loadActividadDiaria(),
    checkHealth()
  ]);
  
  updateLastUpdate();
}

document.addEventListener('DOMContentLoaded', () => {
  loadAllData();
  
  setInterval(loadAllData, REFRESH_INTERVAL);
  
  document.getElementById('refreshBtn').addEventListener('click', () => {
    loadAllData();
  });
});