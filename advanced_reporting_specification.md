# Specyfikacja Techniczna: Zaawansowane Raportowanie Pro

**Projekt:** TimeApp®️ - Faza II Rozwoju
**Cel:** Stworzenie nowego widoku "Raporty Pro" z interaktywnymi wykresami pokazującymi rentowność projektu, czas pracy vs. czas fakturowany i analizę trendów.

## 1. Przegląd Funkcjonalności

Nowy widok "Raporty Pro" będzie dostępny dla użytkowników, którzy chcą głęboką analizę swoich danych dotyczących czasu pracy, rentowności i wydajności. Funkcjonalność będzie oparta na Chart.js dla interaktywnych wizualizacji i będzie całkowicie działać offline (bez wymagań backendu).

### 1.1 Główne Metryki Raportowania

| Metrika | Opis | Typ Wykresu | Zastosowanie |
| :--- | :--- | :--- | :--- |
| **Rentowność Projektu** | Przychód vs. Koszt (czas × stawka) | Słupkowy/Liniowy | Identyfikacja projektów rentownych |
| **Czas Pracy vs. Czas Fakturowany** | Porównanie czasu rzeczywistego z czasem naliczonym | Słupkowy (Side-by-Side) | Analiza efektywności fakturowania |
| **Analiza Trendów** | Zmiana przychodów/czasu w czasie | Liniowy | Identyfikacja wzorców sezonowych |
| **Rozkład Czasu po Projektach** | Procent czasu poświęconego na każdy projekt | Kołowy/Pierścieniowy | Wizualizacja alokacji czasu |
| **Stawki Godzinowe** | Średnia stawka godzinowa per projekt/klient | Słupkowy | Porównanie rentowności |
| **Dni Robocze** | Aktywność per dzień tygodnia | Słupkowy | Identyfikacja wzorców pracy |

## 2. Architektura Techniczna

### 2.1 Struktura Komponentów

```
ReportsView (Główny komponent)
├── ReportFilters (Filtry: Data, Projekt, Klient)
├── MetricsOverview (Podsumowanie kluczowych metryk)
│   ├── TotalRevenue
│   ├── TotalHours
│   ├── AverageHourlyRate
│   └── ProjectCount
├── ReportCharts (Wykresy)
│   ├── ProfitabilityChart (Chart.js - Bar)
│   ├── TimeVsInvoicedChart (Chart.js - Bar)
│   ├── TrendChart (Chart.js - Line)
│   ├── TimeDistributionChart (Chart.js - Doughnut)
│   ├── HourlyRateChart (Chart.js - Bar)
│   └── DayOfWeekChart (Chart.js - Bar)
├── DetailedTable (Tabela szczegółów)
└── ExportOptions (Opcje eksportu: PDF, CSV, PNG)
```

### 2.2 Przepływ Danych

```
Local Storage (IndexedDB)
    ↓
Data Aggregation Service
    ├── calculateProjectMetrics()
    ├── calculateTrendData()
    ├── calculateTimeDistribution()
    └── calculateHourlyRates()
    ↓
ReportsView Component
    ├── Renderowanie metryk
    ├── Renderowanie wykresów (Chart.js)
    └── Renderowanie tabel
    ↓
User Interaction
    ├── Filtrowanie danych
    ├── Eksport raportów
    └── Drukowanie
```

## 3. Implementacja Wykresów (Chart.js)

### 3.1 Wykres Rentowności Projektu

```javascript
// Pseudokod: Profitability Chart
function createProfitabilityChart(projects, ctx) {
  const labels = projects.map(p => p.name);
  const revenue = projects.map(p => p.totalRevenue);
  const costs = projects.map(p => p.totalHours * p.hourlyRate);
  const profit = projects.map((p, i) => revenue[i] - costs[i]);

  return new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Przychód',
          data: revenue,
          backgroundColor: 'rgba(74, 222, 128, 0.8)',
          borderColor: 'rgba(74, 222, 128, 1)',
          borderWidth: 2
        },
        {
          label: 'Koszt',
          data: costs,
          backgroundColor: 'rgba(244, 114, 182, 0.8)',
          borderColor: 'rgba(244, 114, 182, 1)',
          borderWidth: 2
        },
        {
          label: 'Zysk',
          data: profit,
          backgroundColor: 'rgba(34, 211, 238, 0.8)',
          borderColor: 'rgba(34, 211, 238, 1)',
          borderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: 'Rentowność Projektu'
        },
        legend: {
          position: 'top'
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value) {
              return value.toLocaleString('pl-PL', {
                style: 'currency',
                currency: 'PLN'
              });
            }
          }
        }
      }
    }
  });
}
```

### 3.2 Wykres Czas Pracy vs. Czas Fakturowany

```javascript
// Pseudokod: Time vs Invoiced Chart
function createTimeVsInvoicedChart(projects, ctx) {
  const labels = projects.map(p => p.name);
  const actualTime = projects.map(p => p.totalHours);
  const invoicedTime = projects.map(p => p.invoicedHours);

  return new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Czas Pracy',
          data: actualTime,
          backgroundColor: 'rgba(79, 70, 229, 0.8)',
          borderColor: 'rgba(79, 70, 229, 1)',
          borderWidth: 2
        },
        {
          label: 'Czas Fakturowany',
          data: invoicedTime,
          backgroundColor: 'rgba(34, 211, 238, 0.8)',
          borderColor: 'rgba(34, 211, 238, 1)',
          borderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: 'Czas Pracy vs. Czas Fakturowany'
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value) {
              return value.toFixed(1) + ' h';
            }
          }
        }
      }
    }
  });
}
```

### 3.3 Wykres Trendów (Liniowy)

```javascript
// Pseudokod: Trend Chart
function createTrendChart(monthlyData, ctx) {
  const labels = monthlyData.map(m => m.month); // ['Styczeń', 'Luty', ...]
  const revenue = monthlyData.map(m => m.revenue);
  const hours = monthlyData.map(m => m.hours);

  return new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Przychód (PLN)',
          data: revenue,
          borderColor: 'rgba(74, 222, 128, 1)',
          backgroundColor: 'rgba(74, 222, 128, 0.1)',
          tension: 0.4,
          fill: true,
          yAxisID: 'y'
        },
        {
          label: 'Godziny Pracy',
          data: hours,
          borderColor: 'rgba(34, 211, 238, 1)',
          backgroundColor: 'rgba(34, 211, 238, 0.1)',
          tension: 0.4,
          fill: true,
          yAxisID: 'y1'
        }
      ]
    },
    options: {
      responsive: true,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        title: {
          display: true,
          text: 'Analiza Trendów'
        }
      },
      scales: {
        y: {
          type: 'linear',
          display: true,
          position: 'left',
          ticks: {
            callback: function(value) {
              return value.toLocaleString('pl-PL', {
                style: 'currency',
                currency: 'PLN'
              });
            }
          }
        },
        y1: {
          type: 'linear',
          display: true,
          position: 'right',
          ticks: {
            callback: function(value) {
              return value.toFixed(0) + ' h';
            }
          }
        }
      }
    }
  });
}
```

### 3.4 Wykres Rozkładu Czasu (Kołowy)

```javascript
// Pseudokod: Time Distribution Chart
function createTimeDistributionChart(projects, ctx) {
  const labels = projects.map(p => p.name);
  const data = projects.map(p => p.totalHours);

  const colors = [
    'rgba(34, 211, 238, 0.8)',
    'rgba(74, 222, 128, 0.8)',
    'rgba(244, 114, 182, 0.8)',
    'rgba(79, 70, 229, 0.8)',
    'rgba(251, 146, 60, 0.8)'
  ];

  return new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [
        {
          data: data,
          backgroundColor: colors.slice(0, labels.length),
          borderColor: colors.slice(0, labels.length).map(c => c.replace('0.8', '1')),
          borderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: 'Rozkład Czasu po Projektach'
        },
        legend: {
          position: 'bottom'
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const percentage = ((context.parsed / total) * 100).toFixed(1);
              return context.label + ': ' + context.parsed.toFixed(1) + 'h (' + percentage + '%)';
            }
          }
        }
      }
    }
  });
}
```

## 4. Funkcje Agregacji Danych

### 4.1 Obliczanie Metryk Projektu

```javascript
// Pseudokod: Data Aggregation Service
class ReportingService {
  constructor(db) {
    this.db = db;
  }

  // Obliczanie metryk dla każdego projektu
  async calculateProjectMetrics(filters = {}) {
    const projects = await this.db.getProjects();
    const timeEntries = await this.db.getTimeEntries(filters);

    return projects.map(project => {
      const projectEntries = timeEntries.filter(e => e.projectId === project.id);
      const totalHours = projectEntries.reduce((sum, e) => sum + e.duration, 0);
      const invoicedHours = projectEntries
        .filter(e => e.invoiced)
        .reduce((sum, e) => sum + e.duration, 0);
      const hourlyRate = project.hourlyRate || 0;
      const totalRevenue = invoicedHours * hourlyRate;

      return {
        id: project.id,
        name: project.name,
        totalHours,
        invoicedHours,
        hourlyRate,
        totalRevenue,
        profitability: ((totalRevenue - (totalHours * hourlyRate)) / totalRevenue * 100).toFixed(1)
      };
    });
  }

  // Obliczanie danych trendów (miesięczne)
  async calculateTrendData(filters = {}) {
    const timeEntries = await this.db.getTimeEntries(filters);
    const months = {};

    timeEntries.forEach(entry => {
      const month = new Date(entry.date).toLocaleDateString('pl-PL', {
        year: 'numeric',
        month: 'long'
      });

      if (!months[month]) {
        months[month] = { revenue: 0, hours: 0, count: 0 };
      }

      months[month].hours += entry.duration;
      months[month].revenue += entry.invoiced ? entry.duration * (entry.hourlyRate || 0) : 0;
      months[month].count += 1;
    });

    return Object.entries(months).map(([month, data]) => ({
      month,
      ...data
    }));
  }

  // Obliczanie rozkładu czasu
  async calculateTimeDistribution(filters = {}) {
    const projects = await this.db.getProjects();
    const timeEntries = await this.db.getTimeEntries(filters);

    return projects.map(project => {
      const projectEntries = timeEntries.filter(e => e.projectId === project.id);
      const totalHours = projectEntries.reduce((sum, e) => sum + e.duration, 0);

      return {
        name: project.name,
        totalHours
      };
    }).filter(p => p.totalHours > 0);
  }

  // Obliczanie stawek godzinowych
  async calculateHourlyRates(filters = {}) {
    const projects = await this.db.getProjects();
    const timeEntries = await this.db.getTimeEntries(filters);

    return projects.map(project => {
      const projectEntries = timeEntries.filter(e => e.projectId === project.id);
      const totalRevenue = projectEntries
        .filter(e => e.invoiced)
        .reduce((sum, e) => sum + e.duration * (e.hourlyRate || 0), 0);
      const totalHours = projectEntries.reduce((sum, e) => sum + e.duration, 0);
      const averageRate = totalHours > 0 ? (totalRevenue / totalHours).toFixed(2) : 0;

      return {
        name: project.name,
        averageRate
      };
    });
  }
}
```

## 5. Opcje Eksportu

### 5.1 Eksport do PDF

Użycie biblioteki `html2pdf.js` lub `jsPDF`:

```javascript
// Pseudokod: PDF Export
async function exportReportToPDF(reportData, fileName) {
  const pdf = new jsPDF();
  
  // Dodanie tytułu
  pdf.setFontSize(16);
  pdf.text('Raport TimeApp®️', 10, 10);
  
  // Dodanie daty
  pdf.setFontSize(10);
  pdf.text(`Data: ${new Date().toLocaleDateString('pl-PL')}`, 10, 20);
  
  // Dodanie metryk
  pdf.setFontSize(12);
  pdf.text('Podsumowanie:', 10, 30);
  pdf.text(`Całkowity przychód: ${reportData.totalRevenue} PLN`, 10, 40);
  pdf.text(`Całkowity czas: ${reportData.totalHours} h`, 10, 50);
  
  // Dodanie tabel i wykresów (konwersja Canvas na obraz)
  // ...
  
  pdf.save(fileName);
}
```

### 5.2 Eksport do CSV

```javascript
// Pseudokod: CSV Export
function exportReportToCSV(reportData, fileName) {
  const csv = [
    ['Projekt', 'Czas Pracy', 'Czas Fakturowany', 'Przychód', 'Rentowność'],
    ...reportData.projects.map(p => [
      p.name,
      p.totalHours,
      p.invoicedHours,
      p.totalRevenue,
      p.profitability + '%'
    ])
  ];

  const csvContent = csv
    .map(row => row.map(cell => `"${cell}"`).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
}
```

### 5.3 Eksport Wykresów jako Obrazy

```javascript
// Pseudokod: Chart Export
async function exportChartAsImage(chartInstance, fileName) {
  const image = chartInstance.toBase64Image();
  const link = document.createElement('a');
  link.href = image;
  link.download = fileName;
  link.click();
}
```

## 6. Filtry i Opcje Raportowania

### 6.1 Dostępne Filtry

- **Zakres Dat:** Od/Do (domyślnie: ostatnie 30 dni)
- **Projekt:** Wybór jednego lub wielu projektów
- **Klient:** Wybór jednego lub wielu klientów
- **Status:** Wszystkie / Zafakturowane / Niezafakturowane
- **Stawka Godzinowa:** Filtrowanie po stawce

### 6.2 Widoki Raportów

1. **Przegląd (Overview):** Podsumowanie kluczowych metryk
2. **Projekty:** Szczegółowe dane per projekt
3. **Klienci:** Szczegółowe dane per klient
4. **Trendy:** Analiza zmian w czasie
5. **Szczegóły:** Tabela wszystkich wpisów czasu z możliwością sortowania

## 7. Wydajność i Optymalizacja

### 7.1 Memoizacja Danych

```javascript
// Pseudokod: Memoization
class CachedReportingService {
  constructor(reportingService) {
    this.service = reportingService;
    this.cache = new Map();
  }

  async calculateProjectMetrics(filters) {
    const key = JSON.stringify(filters);
    if (this.cache.has(key)) {
      return this.cache.get(key);
    }

    const result = await this.service.calculateProjectMetrics(filters);
    this.cache.set(key, result);
    return result;
  }

  clearCache() {
    this.cache.clear();
  }
}
```

### 7.2 Wirtualizacja Tabel

Dla dużych zbiorów danych, użycie biblioteki `react-window` lub `vue-virtual-scroller`:

```javascript
// Pseudokod: Virtualized Table
import { FixedSizeList } from 'react-window';

function VirtualizedReportTable({ data }) {
  return (
    <FixedSizeList
      height={600}
      itemCount={data.length}
      itemSize={35}
      width="100%"
    >
      {({ index, style }) => (
        <div style={style}>
          {/* Renderowanie wiersza */}
        </div>
      )}
    </FixedSizeList>
  );
}
```

## 8. Plan Wdrożenia

### Etap 1: Przygotowanie (Tydzień 1)

1. Projektowanie UI/UX dla widoku "Raporty Pro"
2. Wybór bibliotek (Chart.js, html2pdf, etc.)
3. Projektowanie schematu agregacji danych

### Etap 2: Implementacja (Tydzień 2-3)

1. Wdrożenie ReportingService
2. Wdrożenie komponentów wykresów
3. Wdrożenie filtrów i opcji

### Etap 3: Integracja (Tydzień 4)

1. Integracja z istniejącym kodem aplikacji
2. Testy wydajności
3. Optymalizacja

### Etap 4: Testowanie (Tydzień 5)

1. Testy funkcjonalne
2. Testy wydajności
3. Testy na urządzeniach mobilnych

## 9. Metryki Sukcesu

- **Czas ładowania raportów:** < 1 sekunda dla typowego zestawu danych
- **Interaktywność:** Płynne animacje i przejścia
- **Dokładność:** 100% zgodność danych z wpisami czasu
- **Adopcja:** > 30% użytkowników korzystających z raportów w ciągu 1 miesiąca
- **Satysfakcja:** > 4.5/5 gwiazdek w recenzjach
