const DEV_DATA = {
  periods: ['Periode 1', 'Periode 2', 'Periode 3', 'Periode 4', 'Periode 5', 'Periode 6'],
  categories: ['Kategori A', 'Kategori B', 'Kategori C', 'Kategori D'],
  valuesByCategory: {
    A: [42, 48, 45, 57, 63, 59],
    B: [31, 36, 41, 39, 47, 52],
    C: [24, 22, 29, 34, 31, 38],
    D: [16, 21, 19, 25, 28, 26]
  },
  scatterByCategory: {
    A: [{ x: 12, y: 28 }, { x: 18, y: 36 }, { x: 24, y: 43 }, { x: 31, y: 55 }],
    B: [{ x: 10, y: 22 }, { x: 16, y: 29 }, { x: 22, y: 35 }, { x: 29, y: 44 }],
    C: [{ x: 14, y: 24 }, { x: 20, y: 31 }, { x: 27, y: 39 }, { x: 34, y: 47 }],
    D: [{ x: 8, y: 18 }, { x: 15, y: 24 }, { x: 21, y: 30 }, { x: 28, y: 38 }]
  }
};

const CATEGORY_KEYS = ['A', 'B', 'C', 'D'];
const LIGHT_COLORS = ['#245bff', '#6fae00', '#0797a6', '#e8890c', '#e83232', '#0b3fb8'];
const DARK_COLORS = ['#6fa8dc', '#e07a4f', '#3fa58f', '#e0b34e', '#b58ab0', '#9aa6b2'];

function chartColors() {
  return document.body.classList.contains('dark') ? DARK_COLORS : LIGHT_COLORS;
}
const charts = {};
let tableRows = [];
let sortState = { key: 'total', direction: -1 };

const categoryFilter = document.querySelector('#categoryFilter');
const periodFilter = document.querySelector('#periodFilter');

function selectedCategoryKeys() {
  return categoryFilter.value === 'all' ? CATEGORY_KEYS : [categoryFilter.value];
}

function selectedPeriodIndexes() {
  if (periodFilter.value === 'first') return [0, 1, 2];
  if (periodFilter.value === 'second') return [3, 4, 5];
  return [0, 1, 2, 3, 4, 5];
}

function valuesForPeriods(key, indexes) {
  return indexes.map((index) => DEV_DATA.valuesByCategory[key][index]);
}

function sum(values) {
  return values.reduce((total, value) => total + value, 0);
}

function chartOptions(extra = {}) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 800, easing: 'easeOutQuart' },
    interaction: { mode: 'nearest', intersect: false },
    plugins: {
      legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } },
      tooltip: { enabled: true }
    },
    ...extra
  };
}

function buildChartData() {
  const keys = selectedCategoryKeys();
  const indexes = selectedPeriodIndexes();
  const labels = indexes.map((index) => DEV_DATA.periods[index]);
  const totalsByPeriod = indexes.map((index) =>
    sum(keys.map((key) => DEV_DATA.valuesByCategory[key][index]))
  );
  const totalsByCategory = keys.map((key) => sum(valuesForPeriods(key, indexes)));
  const categoryLabels = keys.map((key) => `Kategori ${key}`);
  const growth = totalsByPeriod.map((value, index) => {
    if (index === 0) return 0;
    const previous = totalsByPeriod[index - 1];
    return Number((((value - previous) / previous) * 100).toFixed(1));
  });

  return { keys, indexes, labels, totalsByPeriod, totalsByCategory, categoryLabels, growth };
}

function createCharts() {
  charts.line = new Chart(document.querySelector('#lineChart'), {
    type: 'line',
    data: { labels: [], datasets: [] },
    options: chartOptions({ scales: { y: { beginAtZero: true } } })
  });

  charts.bar = new Chart(document.querySelector('#barChart'), {
    type: 'bar',
    data: { labels: [], datasets: [] },
    options: chartOptions({
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: { enabled: true }
      },
      scales: { x: { beginAtZero: true } }
    })
  });

  charts.doughnut = new Chart(document.querySelector('#doughnutChart'), {
    type: 'doughnut',
    data: { labels: [], datasets: [] },
    options: chartOptions({
      plugins: {
        legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } },
        tooltip: {
          callbacks: {
            label(context) {
              const total = sum(context.dataset.data);
              const percent = total ? (context.parsed / total) * 100 : 0;
              return `${context.label}: ${context.parsed} (${percent.toFixed(1)}%)`;
            }
          }
        }
      }
    })
  });

  charts.scatter = new Chart(document.querySelector('#scatterChart'), {
    type: 'scatter',
    data: { datasets: [] },
    options: chartOptions({
      scales: {
        x: { title: { display: true, text: 'Variabel X dummy' } },
        y: { title: { display: true, text: 'Variabel Y dummy' }, beginAtZero: true }
      }
    })
  });

  charts.stacked = new Chart(document.querySelector('#stackedChart'), {
    type: 'bar',
    data: { labels: [], datasets: [] },
    options: chartOptions({
      scales: {
        x: { stacked: true },
        y: { stacked: true, beginAtZero: true }
      }
    })
  });

  charts.mixed = new Chart(document.querySelector('#mixedChart'), {
    type: 'bar',
    data: { labels: [], datasets: [] },
    options: chartOptions({
      scales: {
        y: { beginAtZero: true, title: { display: true, text: 'Volume dummy' } },
        y1: {
          beginAtZero: false,
          position: 'right',
          grid: { drawOnChartArea: false },
          title: { display: true, text: 'Laju (%)' }
        }
      }
    })
  });
}

function updateStats(data) {
  const total = sum(data.totalsByPeriod);
  const average = data.totalsByPeriod.length ? total / data.totalsByPeriod.length : 0;
  const topIndex = data.totalsByCategory.indexOf(Math.max(...data.totalsByCategory));

  document.querySelector('#statTotal').textContent = total.toLocaleString('id-ID');
  document.querySelector('#statAverage').textContent = average.toLocaleString('id-ID', {
    maximumFractionDigits: 1
  });
  document.querySelector('#statTopCategory').textContent = data.categoryLabels[topIndex] || '-';
  document.querySelector('#statTopValue').textContent =
    `Total dummy ${(data.totalsByCategory[topIndex] || 0).toLocaleString('id-ID')}`;
}

function updateTable(data) {
  const grandTotal = sum(data.totalsByCategory);
  tableRows = data.keys.map((key, index) => {
    const total = data.totalsByCategory[index];
    return {
      category: `Kategori ${key}`,
      total,
      average: total / data.indexes.length,
      share: grandTotal ? (total / grandTotal) * 100 : 0
    };
  });
  renderTable();
}

function renderTable() {
  const rows = [...tableRows].sort((a, b) => {
    const left = a[sortState.key];
    const right = b[sortState.key];
    if (typeof left === 'string') return left.localeCompare(right) * sortState.direction;
    return (left - right) * sortState.direction;
  });

  document.querySelector('#verificationTableBody').innerHTML = rows.map((row) => `
    <tr>
      <td>${row.category}</td>
      <td>${row.total.toLocaleString('id-ID')}</td>
      <td>${row.average.toLocaleString('id-ID', { maximumFractionDigits: 1 })}</td>
      <td>${row.share.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%</td>
    </tr>
  `).join('');
}

function updateCharts() {
  const data = buildChartData();

  charts.line.data.labels = data.labels;
  charts.line.data.datasets = data.keys.map((key, index) => ({
    label: `Kategori ${key}`,
    data: valuesForPeriods(key, data.indexes),
    borderColor: chartColors()[index],
    backgroundColor: chartColors()[index],
    tension: 0.3,
    fill: false
  }));
  charts.line.update();

  const ranking = data.categoryLabels
    .map((label, index) => ({ label, value: data.totalsByCategory[index] }))
    .sort((a, b) => b.value - a.value);
  charts.bar.data.labels = ranking.map((item) => item.label);
  charts.bar.data.datasets = [{
    label: 'Total nilai dummy',
    data: ranking.map((item) => item.value),
    backgroundColor: chartColors()
  }];
  charts.bar.update();

  charts.doughnut.data.labels = data.categoryLabels;
  charts.doughnut.data.datasets = [{
    label: 'Proporsi dummy',
    data: data.totalsByCategory,
    backgroundColor: chartColors()
  }];
  charts.doughnut.update();

  charts.scatter.data.datasets = data.keys.map((key, index) => ({
    label: `Kategori ${key}`,
    data: DEV_DATA.scatterByCategory[key],
    backgroundColor: chartColors()[index]
  }));
  charts.scatter.update();

  charts.stacked.data.labels = data.labels;
  charts.stacked.data.datasets = data.keys.map((key, index) => ({
    label: `Kategori ${key}`,
    data: valuesForPeriods(key, data.indexes),
    backgroundColor: chartColors()[index]
  }));
  charts.stacked.update();

  charts.mixed.data.labels = data.labels;
  charts.mixed.data.datasets = [
    {
      type: 'line',
      label: 'Laju perubahan (%)',
      data: data.growth,
      borderColor: chartColors()[4],
      backgroundColor: chartColors()[4],
      borderWidth: 3,
      pointRadius: 4,
      pointHoverRadius: 6,
      tension: 0.25,
      order: 1,
      yAxisID: 'y1'
    },
    {
      type: 'bar',
      label: 'Volume dummy',
      data: data.totalsByPeriod,
      backgroundColor: chartColors()[0],
      order: 2,
      yAxisID: 'y'
    }
  ];
  charts.mixed.update();

  updateStats(data);
  updateTable(data);
}

function downloadCsv() {
  const header = 'kategori,total,rata_rata,proporsi_persen';
  const lines = tableRows.map((row) =>
    [row.category, row.total, row.average.toFixed(1), row.share.toFixed(1)].join(',')
  );
  const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'data-dummy-dashboard.csv';
  link.click();
  URL.revokeObjectURL(url);
}

function setupNavigation() {
  const links = [...document.querySelectorAll('.side-nav a')];

  function setActive(link) {
    links.forEach((item) => {
      const isActive = item === link;
      item.classList.toggle('is-active', isActive);
      if (isActive) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
  }

  links.forEach((link) => {
    link.addEventListener('click', () => setActive(link));
  });

  const current = links.find((link) => link.getAttribute('href') === window.location.hash);
  if (current) setActive(current);
}

function setupShell() {
  const shell = document.querySelector('#appShell');
  const sidebar = document.querySelector('#sidebar');
  const backdrop = document.querySelector('#drawerBackdrop');
  const menuButton = document.querySelector('#menuButton');

  document.querySelector('#collapseButton').addEventListener('click', () => {
    shell.classList.toggle('sidebar-collapsed');
  });

  function closeDrawer() {
    sidebar.classList.remove('is-open');
    backdrop.hidden = true;
    menuButton.setAttribute('aria-expanded', 'false');
  }

  menuButton.addEventListener('click', () => {
    const isOpen = sidebar.classList.toggle('is-open');
    backdrop.hidden = !isOpen;
    menuButton.setAttribute('aria-expanded', String(isOpen));
  });
  backdrop.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeDrawer();
  });

  const themeButton = document.querySelector('#themeButton');
  themeButton.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark');
    themeButton.textContent = isDark ? 'Tema Terang' : 'Tema Gelap';
    themeButton.setAttribute('aria-pressed', String(isDark));
    updateCharts();
  });
}

categoryFilter.addEventListener('change', updateCharts);
periodFilter.addEventListener('change', updateCharts);
document.querySelector('#resetFilterButton').addEventListener('click', () => {
  categoryFilter.value = 'all';
  periodFilter.value = 'all';
  updateCharts();
});
document.querySelector('#downloadCsvButton').addEventListener('click', downloadCsv);
document.querySelectorAll('[data-sort]').forEach((button) => {
  button.addEventListener('click', () => {
    const key = button.dataset.sort;
    if (sortState.key === key) sortState.direction *= -1;
    else sortState = { key, direction: key === 'category' ? 1 : -1 };
    renderTable();
  });
});

setupNavigation();
setupShell();
createCharts();
updateCharts();
