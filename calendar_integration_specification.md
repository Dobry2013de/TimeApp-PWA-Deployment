# Specyfikacja Techniczna: Integracja z Kalendarzem

**Projekt:** TimeApp®️ - Faza II Rozwoju
**Cel:** Dodanie funkcji eksportu wpisów czasu do kalendarza (iCalendar/Google Calendar) oraz importu zadań z kalendarza.

## 1. Przegląd Funkcjonalności

Integracja z kalendarzem umożliwi użytkownikom:

1. **Eksport wpisów czasu do iCalendar (.ics)** - Możliwość pobrania wpisów czasu w formacie standardowym
2. **Synchronizacja z Google Calendar** - Dwukierunkowa synchronizacja (wysyłanie i pobieranie zdarzeń)
3. **Import zadań z kalendarza** - Automatyczne tworzenie wpisów czasu na podstawie zdarzeń z kalendarza
4. **Wyświetlanie kalendarza w aplikacji** - Wbudowany widok kalendarza z wpisami czasu
5. **Powiadomienia o zbliżających się zadaniach** - Alerty dla zaplanowanych prac

## 2. Architektura Systemu

### 2.1 Komponenty

```
CalendarIntegrationModule
├── CalendarView (Widok kalendarza)
│   ├── MonthView
│   ├── WeekView
│   └── DayView
├── CalendarSync (Synchronizacja)
│   ├── GoogleCalendarSync
│   ├── iCalendarExport
│   └── TaskImport
├── CalendarSettings (Ustawienia)
│   ├── GoogleAuth
│   ├── CalendarSelection
│   └── SyncPreferences
└── CalendarNotifications (Powiadomienia)
    ├── UpcomingTaskAlert
    └── SyncStatusNotification
```

### 2.2 Przepływ Danych

```
TimeApp Database (IndexedDB)
    ↓
CalendarSync Service
    ├── Export to iCalendar (.ics)
    ├── Sync with Google Calendar
    └── Import from Calendar
    ↓
Google Calendar API / iCalendar Standard
    ↓
User's Calendar (Google Calendar / Other)
```

## 3. Eksport do iCalendar (.ics)

### 3.1 Format iCalendar

iCalendar to standardowy format (RFC 5545) dla wymiany danych kalendarzowych. Każdy wpis czasu będzie konwertowany na zdarzenie iCalendar.

```javascript
// Pseudokod: iCalendar Export
class iCalendarExporter {
  constructor(db) {
    this.db = db;
  }

  // Konwersja wpisu czasu na zdarzenie iCalendar
  timeEntryToICalendarEvent(entry) {
    const startDate = new Date(entry.startTime);
    const endDate = new Date(entry.endTime);

    return {
      uid: `timeapp-${entry.id}@timeapp.local`,
      dtstamp: new Date().toISOString(),
      dtstart: this.formatDate(startDate),
      dtend: this.formatDate(endDate),
      summary: `[${entry.projectName}] ${entry.taskName || 'Brak nazwy'}`,
      description: entry.description || '',
      location: entry.location || '',
      categories: [entry.projectName, entry.clientName],
      status: entry.invoiced ? 'COMPLETED' : 'IN-PROCESS',
      x_timeapp_billable: entry.invoiced ? 'TRUE' : 'FALSE',
      x_timeapp_hourly_rate: entry.hourlyRate || ''
    };
  }

  // Generowanie pliku .ics
  async generateICalendarFile(filters = {}) {
    const entries = await this.db.getTimeEntries(filters);
    
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//TimeApp//TimeApp//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      `X-WR-CALNAME:TimeApp - ${new Date().toLocaleDateString('pl-PL')}`,
      'X-WR-TIMEZONE:Europe/Warsaw',
      'BEGIN:VTIMEZONE',
      'TZID:Europe/Warsaw',
      'BEGIN:STANDARD',
      'DTSTART:19701025T030000',
      'TZOFFSETFROM:+0200',
      'TZOFFSETTO:+0100',
      'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
      'END:STANDARD',
      'BEGIN:DAYLIGHT',
      'DTSTART:19700329T020000',
      'TZOFFSETFROM:+0100',
      'TZOFFSETTO:+0200',
      'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
      'END:DAYLIGHT',
      'END:VTIMEZONE'
    ];

    // Dodanie zdarzeń
    for (const entry of entries) {
      const event = this.timeEntryToICalendarEvent(entry);
      icsContent.push(this.eventToICS(event));
    }

    icsContent.push('END:VCALENDAR');
    return icsContent.join('\r\n');
  }

  // Konwersja obiektu zdarzenia na format ICS
  eventToICS(event) {
    return [
      'BEGIN:VEVENT',
      `UID:${event.uid}`,
      `DTSTAMP:${this.formatDatetime(event.dtstamp)}`,
      `DTSTART:${event.dtstart}`,
      `DTEND:${event.dtend}`,
      `SUMMARY:${this.escapeICS(event.summary)}`,
      `DESCRIPTION:${this.escapeICS(event.description)}`,
      `LOCATION:${this.escapeICS(event.location)}`,
      `CATEGORIES:${event.categories.join(',')}`,
      `STATUS:${event.status}`,
      `X-TIMEAPP-BILLABLE:${event.x_timeapp_billable}`,
      `X-TIMEAPP-HOURLY-RATE:${event.x_timeapp_hourly_rate}`,
      'END:VEVENT'
    ].join('\r\n');
  }

  // Formatowanie daty w formacie iCalendar
  formatDate(date) {
    return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  }

  formatDatetime(date) {
    return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  }

  // Escape specjalnych znaków w ICS
  escapeICS(text) {
    if (!text) return '';
    return text
      .replace(/\\/g, '\\\\')
      .replace(/,/g, '\\,')
      .replace(/;/g, '\\;')
      .replace(/\n/g, '\\n');
  }

  // Pobranie pliku .ics
  async downloadICalendarFile(fileName = 'timeapp-export.ics') {
    const icsContent = await this.generateICalendarFile();
    const blob = new Blob([icsContent], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  }
}
```

## 4. Synchronizacja z Google Calendar

### 4.1 Autentykacja OAuth 2.0

```javascript
// Pseudokod: Google Calendar OAuth
class GoogleCalendarAuth {
  constructor(clientId, clientSecret, redirectUri) {
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.redirectUri = redirectUri;
    this.accessToken = null;
    this.refreshToken = null;
  }

  // Inicjacja procesu autoryzacji
  initiateAuth() {
    const scope = [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/calendar.events'
    ];

    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.append('client_id', this.clientId);
    authUrl.searchParams.append('redirect_uri', this.redirectUri);
    authUrl.searchParams.append('response_type', 'code');
    authUrl.searchParams.append('scope', scope.join(' '));
    authUrl.searchParams.append('access_type', 'offline');

    window.location.href = authUrl.toString();
  }

  // Wymiana kodu na token
  async exchangeCodeForToken(code) {
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: this.clientId,
        client_secret: this.clientSecret,
        redirect_uri: this.redirectUri,
        grant_type: 'authorization_code'
      })
    });

    const data = await response.json();
    this.accessToken = data.access_token;
    this.refreshToken = data.refresh_token;

    // Przechowywanie tokenów (bezpiecznie!)
    await this.storeTokens(data);
    return data;
  }

  // Odświeżenie tokenu dostępu
  async refreshAccessToken() {
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        refresh_token: this.refreshToken,
        grant_type: 'refresh_token'
      })
    });

    const data = await response.json();
    this.accessToken = data.access_token;
    return data;
  }

  // Przechowywanie tokenów w bezpiecznym magazynie
  async storeTokens(data) {
    // Przechowywanie w IndexedDB z szyfrowaniem
    // NIGDY nie przechowywać w localStorage!
  }
}
```

### 4.2 Synchronizacja Zdarzeń

```javascript
// Pseudokod: Google Calendar Sync
class GoogleCalendarSync {
  constructor(auth, db) {
    this.auth = auth;
    this.db = db;
    this.calendarId = 'primary';
  }

  // Wysłanie wpisu czasu do Google Calendar
  async pushTimeEntryToCalendar(entry) {
    const event = {
      summary: `[${entry.projectName}] ${entry.taskName || 'Brak nazwy'}`,
      description: entry.description || '',
      start: {
        dateTime: new Date(entry.startTime).toISOString(),
        timeZone: 'Europe/Warsaw'
      },
      end: {
        dateTime: new Date(entry.endTime).toISOString(),
        timeZone: 'Europe/Warsaw'
      },
      extendedProperties: {
        private: {
          timeappId: entry.id,
          projectId: entry.projectId,
          billable: entry.invoiced ? 'true' : 'false',
          hourlyRate: entry.hourlyRate || ''
        }
      }
    };

    const response = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${this.calendarId}/events`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.auth.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(event)
      }
    );

    const data = await response.json();
    
    // Przechowywanie Google Event ID w TimeApp
    await this.db.updateTimeEntry(entry.id, {
      googleEventId: data.id
    });

    return data;
  }

  // Pobranie zdarzeń z Google Calendar
  async pullEventsFromCalendar(timeMin, timeMax) {
    const response = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${this.calendarId}/events?` +
      `timeMin=${timeMin}&timeMax=${timeMax}&maxResults=250`,
      {
        headers: {
          'Authorization': `Bearer ${this.auth.accessToken}`
        }
      }
    );

    const data = await response.json();
    return data.items || [];
  }

  // Dwukierunkowa synchronizacja
  async syncBidirectional() {
    const now = new Date();
    const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const oneMonthLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    // 1. Wysłanie nowych wpisów czasu do Google Calendar
    const unsyncedEntries = await this.db.getUnsyncedTimeEntries();
    for (const entry of unsyncedEntries) {
      await this.pushTimeEntryToCalendar(entry);
    }

    // 2. Pobranie zdarzeń z Google Calendar
    const events = await this.pullEventsFromCalendar(
      oneMonthAgo.toISOString(),
      oneMonthLater.toISOString()
    );

    // 3. Importowanie zdarzeń jako zadania
    for (const event of events) {
      await this.importEventAsTask(event);
    }
  }

  // Import zdarzenia jako zadania
  async importEventAsTask(event) {
    // Sprawdzenie, czy zdarzenie jest już w TimeApp
    const existing = await this.db.getTimeEntryByGoogleEventId(event.id);
    if (existing) return;

    // Tworzenie nowego wpisu czasu na podstawie zdarzenia
    const newEntry = {
      taskName: event.summary,
      description: event.description || '',
      startTime: new Date(event.start.dateTime),
      endTime: new Date(event.end.dateTime),
      projectId: null, // Użytkownik będzie musiał przypisać projekt
      googleEventId: event.id,
      synced: true
    };

    await this.db.createTimeEntry(newEntry);
  }
}
```

## 5. Widok Kalendarza w Aplikacji

### 5.1 Komponenty Kalendarza

```javascript
// Pseudokod: Calendar View Component
class CalendarView {
  constructor(db, syncService) {
    this.db = db;
    this.sync = syncService;
    this.currentDate = new Date();
    this.viewMode = 'month'; // 'month', 'week', 'day'
  }

  // Renderowanie widoku miesięcznego
  async renderMonthView() {
    const entries = await this.db.getTimeEntriesForMonth(this.currentDate);
    const calendar = this.buildCalendarGrid(this.currentDate);

    // Dodanie wpisów czasu do dni
    for (const entry of entries) {
      const day = new Date(entry.startTime).getDate();
      calendar[day].entries.push(entry);
    }

    return this.renderCalendarHTML(calendar);
  }

  // Renderowanie widoku tygodniowego
  async renderWeekView() {
    const startOfWeek = this.getStartOfWeek(this.currentDate);
    const entries = await this.db.getTimeEntriesForWeek(startOfWeek);

    const weekDays = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(startOfWeek);
      day.setDate(day.getDate() + i);
      weekDays.push({
        date: day,
        entries: entries.filter(e => 
          new Date(e.startTime).toDateString() === day.toDateString()
        )
      });
    }

    return this.renderWeekHTML(weekDays);
  }

  // Renderowanie widoku dziennego
  async renderDayView() {
    const entries = await this.db.getTimeEntriesForDay(this.currentDate);
    
    // Sortowanie wpisów po godzinie
    entries.sort((a, b) => 
      new Date(a.startTime) - new Date(b.startTime)
    );

    return this.renderDayHTML(this.currentDate, entries);
  }

  // Interaktywne zdarzenia
  onEventClick(entry) {
    // Otworzenie szczegółów wpisu
    this.showEntryDetails(entry);
  }

  onDayClick(date) {
    // Tworzenie nowego wpisu dla wybranego dnia
    this.showCreateEntryDialog(date);
  }

  // Synchronizacja z Google Calendar
  async syncWithGoogleCalendar() {
    try {
      await this.sync.syncBidirectional();
      this.showNotification('Synchronizacja zakończona pomyślnie');
      this.refresh();
    } catch (error) {
      this.showError('Błąd synchronizacji: ' + error.message);
    }
  }
}
```

## 6. Powiadomienia o Zbliżających się Zadaniach

### 6.1 Powiadomienia PWA

```javascript
// Pseudokod: Calendar Notifications
class CalendarNotifications {
  constructor(db) {
    this.db = db;
  }

  // Sprawdzanie zbliżających się zadań
  async checkUpcomingTasks() {
    const now = new Date();
    const nextHour = new Date(now.getTime() + 60 * 60 * 1000);

    const upcomingTasks = await this.db.getTimeEntriesBetween(now, nextHour);

    for (const task of upcomingTasks) {
      await this.sendNotification(task);
    }
  }

  // Wysłanie powiadomienia
  async sendNotification(task) {
    if (!('Notification' in window)) {
      console.log('Powiadomienia nie są obsługiwane');
      return;
    }

    if (Notification.permission === 'granted') {
      const notification = new Notification('TimeApp - Zbliżające się zadanie', {
        body: `${task.taskName} (${task.projectName}) za ~1 godzinę`,
        icon: '/icons/icon-192x192.png',
        tag: `task-${task.id}`,
        requireInteraction: true
      });

      notification.onclick = () => {
        window.focus();
        // Otworzenie aplikacji i przejście do wpisu
      };
    }
  }

  // Inicjacja periodycznego sprawdzania
  startNotificationScheduler(interval = 5 * 60 * 1000) {
    setInterval(() => {
      this.checkUpcomingTasks();
    }, interval);
  }
}
```

## 7. Ustawienia Integracji

### 7.1 Panel Ustawień

Użytkownik będzie mógł:

- Włączyć/wyłączyć synchronizację z Google Calendar
- Wybrać, które kalendarze synchronizować
- Ustawić kierunek synchronizacji (dwukierunkowa, tylko wysyłanie, tylko pobieranie)
- Skonfigurować powiadomienia o zbliżających się zadaniach
- Zarządzać autoryzacją Google

## 8. Plan Wdrożenia

### Etap 1: Przygotowanie (Tydzień 1)

1. Konfiguracja Google Calendar API
2. Projektowanie UI dla ustawień
3. Projektowanie schematu przechowywania tokenów

### Etap 2: Implementacja (Tydzień 2-3)

1. Wdrożenie iCalendar Exporter
2. Wdrożenie Google Calendar Sync
3. Wdrożenie Calendar View

### Etap 3: Integracja (Tydzień 4)

1. Integracja z istniejącym kodem
2. Testy synchronizacji
3. Testy powiadomień

### Etap 4: Testowanie (Tydzień 5)

1. Testy funkcjonalne
2. Testy bezpieczeństwa (OAuth, tokeny)
3. Testy wydajności

## 9. Bezpieczeństwo

- **OAuth 2.0:** Bezpieczna autentykacja z Google
- **Przechowywanie tokenów:** IndexedDB z szyfrowaniem (nigdy localStorage!)
- **Refresh Token Rotation:** Automatyczne odświeżanie tokenów
- **HTTPS Only:** Wszystkie komunikacje szyfrowane

## 10. Metryki Sukcesu

- **Czas synchronizacji:** < 5 sekund
- **Niezawodność:** 99.5% uptime
- **Adopcja:** > 20% użytkowników korzystających z integracji
- **Satysfakcja:** > 4.5/5 gwiazdek w recenzjach
