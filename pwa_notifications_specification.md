# Specyfikacja Techniczna: Powiadomienia PWA

**Projekt:** TimeApp®️ - Faza II Rozwoju
**Cel:** Wdrożenie zaawansowanych powiadomień PWA dla rozpoczęcia/zakończenia śledzenia czasu, zbliżających się zadań i synchronizacji danych.

## 1. Przegląd Funkcjonalności

Powiadomienia PWA będą obejmować:

1. **Powiadomienia o Śledzeniu Czasu** - Alert przy rozpoczęciu/zatrzymaniu licznika
2. **Powiadomienia o Zbliżających się Zadaniach** - Przypomnienia o zaplanowanych pracach
3. **Powiadomienia o Synchronizacji** - Status synchronizacji z backendem
4. **Powiadomienia o Osiągnięciach** - Motywacyjne komunikaty (np. "Pracowałeś 40 godzin w tym tygodniu!")
5. **Powiadomienia o Problemach** - Alerty o błędach lub problemach z aplikacją

## 2. Architektura Systemu

### 2.1 Komponenty

```
NotificationSystem
├── NotificationManager (Zarządzanie powiadomieniami)
│   ├── createNotification()
│   ├── scheduleNotification()
│   └── dismissNotification()
├── NotificationTypes (Typy powiadomień)
│   ├── TimerNotification
│   ├── TaskReminderNotification
│   ├── SyncNotification
│   ├── AchievementNotification
│   └── ErrorNotification
├── NotificationService (Service Worker)
│   ├── handlePushNotification()
│   ├── handleNotificationClick()
│   └── handleNotificationClose()
└── NotificationSettings (Ustawienia)
    ├── enableNotifications
    ├── notificationTypes
    └── notificationTiming
```

### 2.2 Przepływ Danych

```
User Action / System Event
    ↓
NotificationManager
    ├── Walidacja ustawień
    ├── Formatowanie wiadomości
    └── Planowanie powiadomienia
    ↓
Service Worker
    ├── Wyświetlenie powiadomienia
    ├── Obsługa interakcji
    └── Logowanie
    ↓
User Interaction
    ├── Klik na powiadomienie
    ├── Zamknięcie powiadomienia
    └── Akcja (np. wznowienie śledzenia)
```

## 3. Implementacja Powiadomień

### 3.1 Notification API (Podstawowe)

```javascript
// Pseudokod: Basic Notification API
class NotificationManager {
  constructor() {
    this.notificationQueue = [];
    this.activeNotifications = new Map();
  }

  // Sprawdzenie obsługi powiadomień
  static isSupported() {
    return 'Notification' in window;
  }

  // Żądanie uprawnień
  static async requestPermission() {
    if (!this.isSupported()) {
      return 'denied';
    }

    if (Notification.permission === 'granted') {
      return 'granted';
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission;
    }

    return 'denied';
  }

  // Tworzenie powiadomienia
  async showNotification(title, options = {}) {
    if (Notification.permission !== 'granted') {
      console.warn('Powiadomienia nie są dozwolone');
      return null;
    }

    const defaultOptions = {
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-96x96.png',
      tag: `notification-${Date.now()}`,
      requireInteraction: false,
      vibrate: [200, 100, 200]
    };

    const mergedOptions = { ...defaultOptions, ...options };

    // Jeśli Service Worker jest dostępny, użyj go
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      return navigator.serviceWorker.controller.postMessage({
        type: 'SHOW_NOTIFICATION',
        title,
        options: mergedOptions
      });
    }

    // Fallback na Notification API
    const notification = new Notification(title, mergedOptions);
    this.activeNotifications.set(mergedOptions.tag, notification);

    notification.onclick = () => {
      window.focus();
      this.handleNotificationClick(mergedOptions.tag);
    };

    notification.onclose = () => {
      this.activeNotifications.delete(mergedOptions.tag);
    };

    return notification;
  }

  // Obsługa kliknięcia na powiadomienie
  handleNotificationClick(tag) {
    // Wysłanie zdarzenia do aplikacji
    window.dispatchEvent(new CustomEvent('notificationClick', { detail: { tag } }));
  }

  // Zamknięcie powiadomienia
  dismissNotification(tag) {
    const notification = this.activeNotifications.get(tag);
    if (notification) {
      notification.close();
      this.activeNotifications.delete(tag);
    }
  }

  // Zamknięcie wszystkich powiadomień
  dismissAllNotifications() {
    for (const notification of this.activeNotifications.values()) {
      notification.close();
    }
    this.activeNotifications.clear();
  }
}
```

### 3.2 Service Worker Notifications

```javascript
// Pseudokod: Service Worker Notifications
self.addEventListener('message', (event) => {
  if (event.data.type === 'SHOW_NOTIFICATION') {
    const { title, options } = event.data;
    self.registration.showNotification(title, options);
  }
});

// Obsługa kliknięcia na powiadomienie
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  // Otworzenie okna aplikacji lub przejście do odpowiedniej strony
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then((clientList) => {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if (client.url === '/' && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );

  // Wysłanie wiadomości do aplikacji
  self.clients.matchAll().then((clients) => {
    clients.forEach((client) => {
      client.postMessage({
        type: 'NOTIFICATION_CLICKED',
        tag: event.notification.tag
      });
    });
  });
});

// Obsługa zamknięcia powiadomienia
self.addEventListener('notificationclose', (event) => {
  console.log('Powiadomienie zamknięte:', event.notification.tag);
});
```

## 4. Typy Powiadomień

### 4.1 Powiadomienia o Śledzeniu Czasu

```javascript
// Pseudokod: Timer Notifications
class TimerNotification {
  constructor(notificationManager, db) {
    this.manager = notificationManager;
    this.db = db;
  }

  // Powiadomienie o rozpoczęciu śledzenia
  async notifyTimerStarted(entry) {
    await this.manager.showNotification(
      'Śledzenie czasu rozpoczęte',
      {
        body: `${entry.projectName} - ${entry.taskName || 'Brak nazwy'}`,
        tag: `timer-started-${entry.id}`,
        icon: '/icons/timer-start.png',
        badge: '/icons/badge-green.png',
        actions: [
          {
            action: 'pause',
            title: 'Wstrzymaj',
            icon: '/icons/pause.png'
          },
          {
            action: 'stop',
            title: 'Zatrzymaj',
            icon: '/icons/stop.png'
          }
        ],
        requireInteraction: false
      }
    );
  }

  // Powiadomienie o zatrzymaniu śledzenia
  async notifyTimerStopped(entry, duration) {
    await this.manager.showNotification(
      'Śledzenie czasu zatrzymane',
      {
        body: `Czas pracy: ${this.formatDuration(duration)}`,
        tag: `timer-stopped-${entry.id}`,
        icon: '/icons/timer-stop.png',
        badge: '/icons/badge-blue.png',
        requireInteraction: false
      }
    );
  }

  // Powiadomienie o długim okresie pracy (co godzinę)
  async notifyLongWorkSession(duration) {
    if (duration % 3600000 === 0) { // Co godzinę
      await this.manager.showNotification(
        'Pracujesz już długo!',
        {
          body: `Pracujesz już ${this.formatDuration(duration)}. Może czas na przerwę?`,
          tag: 'work-session-reminder',
          icon: '/icons/break-reminder.png',
          badge: '/icons/badge-orange.png',
          actions: [
            {
              action: 'take-break',
              title: 'Weź przerwę',
              icon: '/icons/break.png'
            }
          ],
          requireInteraction: true
        }
      );
    }
  }

  formatDuration(ms) {
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    return `${hours}h ${minutes}m`;
  }
}
```

### 4.2 Powiadomienia o Zbliżających się Zadaniach

```javascript
// Pseudokod: Task Reminder Notifications
class TaskReminderNotification {
  constructor(notificationManager, db) {
    this.manager = notificationManager;
    this.db = db;
  }

  // Inicjacja monitorowania zadań
  async startMonitoring() {
    setInterval(() => {
      this.checkUpcomingTasks();
    }, 5 * 60 * 1000); // Co 5 minut
  }

  // Sprawdzenie zbliżających się zadań
  async checkUpcomingTasks() {
    const now = new Date();
    const nextHour = new Date(now.getTime() + 60 * 60 * 1000);
    const nextDay = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Zadania w ciągu następnej godziny
    const urgentTasks = await this.db.getScheduledTasksBetween(now, nextHour);
    for (const task of urgentTasks) {
      await this.notifyUrgentTask(task);
    }

    // Zadania w ciągu następnego dnia
    const upcomingTasks = await this.db.getScheduledTasksBetween(nextHour, nextDay);
    for (const task of upcomingTasks) {
      await this.notifyUpcomingTask(task);
    }
  }

  // Powiadomienie o pilnym zadaniu
  async notifyUrgentTask(task) {
    const timeUntil = this.getTimeUntil(task.scheduledTime);

    await this.manager.showNotification(
      'Pilne zadanie!',
      {
        body: `${task.projectName} - ${task.taskName} za ${timeUntil}`,
        tag: `urgent-task-${task.id}`,
        icon: '/icons/urgent.png',
        badge: '/icons/badge-red.png',
        actions: [
          {
            action: 'start-task',
            title: 'Rozpocznij',
            icon: '/icons/play.png'
          },
          {
            action: 'snooze',
            title: 'Przypomnij za 15 min',
            icon: '/icons/snooze.png'
          }
        ],
        requireInteraction: true
      }
    );
  }

  // Powiadomienie o zbliżającym się zadaniu
  async notifyUpcomingTask(task) {
    const timeUntil = this.getTimeUntil(task.scheduledTime);

    await this.manager.showNotification(
      'Zbliżające się zadanie',
      {
        body: `${task.projectName} - ${task.taskName} za ${timeUntil}`,
        tag: `upcoming-task-${task.id}`,
        icon: '/icons/upcoming.png',
        badge: '/icons/badge-yellow.png',
        requireInteraction: false
      }
    );
  }

  getTimeUntil(scheduledTime) {
    const now = new Date();
    const diff = new Date(scheduledTime) - now;
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  }
}
```

### 4.3 Powiadomienia o Synchronizacji

```javascript
// Pseudokod: Sync Notifications
class SyncNotification {
  constructor(notificationManager) {
    this.manager = notificationManager;
  }

  // Powiadomienie o rozpoczęciu synchronizacji
  async notifySyncStarted() {
    await this.manager.showNotification(
      'Synchronizacja w toku...',
      {
        body: 'Synchronizowanie danych z serwerem',
        tag: 'sync-in-progress',
        icon: '/icons/sync.png',
        badge: '/icons/badge-blue.png',
        requireInteraction: false
      }
    );
  }

  // Powiadomienie o pomyślnej synchronizacji
  async notifySyncSuccess(changesCount) {
    await this.manager.showNotification(
      'Synchronizacja zakończona',
      {
        body: `Zsynchronizowano ${changesCount} zmian`,
        tag: 'sync-success',
        icon: '/icons/sync-success.png',
        badge: '/icons/badge-green.png',
        requireInteraction: false
      }
    );
  }

  // Powiadomienie o błędzie synchronizacji
  async notifySyncError(error) {
    await this.manager.showNotification(
      'Błąd synchronizacji',
      {
        body: error.message,
        tag: 'sync-error',
        icon: '/icons/sync-error.png',
        badge: '/icons/badge-red.png',
        actions: [
          {
            action: 'retry',
            title: 'Spróbuj ponownie',
            icon: '/icons/retry.png'
          }
        ],
        requireInteraction: true
      }
    );
  }
}
```

### 4.4 Powiadomienia o Osiągnięciach

```javascript
// Pseudokod: Achievement Notifications
class AchievementNotification {
  constructor(notificationManager, db) {
    this.manager = notificationManager;
    this.db = db;
  }

  // Sprawdzenie osiągnięć
  async checkAchievements() {
    const stats = await this.db.getWeeklyStats();

    // Osiągnięcie: 40 godzin pracy w tygodniu
    if (stats.totalHours >= 40) {
      await this.notifyAchievement('Pracownik Tygodnia', 'Pracowałeś 40 godzin w tym tygodniu!');
    }

    // Osiągnięcie: 5 projektów
    const projectCount = await this.db.getProjectCount();
    if (projectCount >= 5) {
      await this.notifyAchievement('Menedżer Projektów', 'Zarządzasz już 5 projektami!');
    }

    // Osiągnięcie: 100 wpisów czasu
    const entryCount = await this.db.getTimeEntryCount();
    if (entryCount >= 100) {
      await this.notifyAchievement('Mistrz Śledzenia', 'Zalogowałeś już 100 wpisów czasu!');
    }
  }

  // Wyświetlenie osiągnięcia
  async notifyAchievement(title, description) {
    await this.manager.showNotification(
      `🏆 ${title}`,
      {
        body: description,
        tag: `achievement-${title}`,
        icon: '/icons/achievement.png',
        badge: '/icons/badge-gold.png',
        requireInteraction: false
      }
    );
  }
}
```

## 5. Obsługa Akcji w Powiadomieniach

```javascript
// Pseudokod: Notification Action Handling
class NotificationActionHandler {
  constructor(db, timerManager) {
    this.db = db;
    this.timerManager = timerManager;

    // Nasłuchiwanie zdarzeń od Service Workera
    navigator.serviceWorker.controller?.postMessage({
      type: 'LISTEN_NOTIFICATION_ACTIONS'
    });

    window.addEventListener('message', (event) => {
      if (event.data.type === 'NOTIFICATION_ACTION') {
        this.handleAction(event.data.action, event.data.tag);
      }
    });
  }

  async handleAction(action, tag) {
    switch (action) {
      case 'pause':
        await this.timerManager.pauseTimer();
        break;
      case 'stop':
        await this.timerManager.stopTimer();
        break;
      case 'start-task':
        await this.handleStartTask(tag);
        break;
      case 'snooze':
        await this.handleSnooze(tag);
        break;
      case 'take-break':
        await this.handleTakeBreak();
        break;
      case 'retry':
        await this.handleRetrySync();
        break;
      default:
        console.warn('Nieznana akcja:', action);
    }
  }

  async handleStartTask(tag) {
    const taskId = tag.split('-').pop();
    const task = await this.db.getTask(taskId);
    await this.timerManager.startTimer(task);
  }

  async handleSnooze(tag) {
    // Przypomnij za 15 minut
    setTimeout(() => {
      // Powtórz powiadomienie
    }, 15 * 60 * 1000);
  }

  async handleTakeBreak() {
    await this.timerManager.pauseTimer();
    // Zaproponuj powrót do pracy za 15 minut
  }

  async handleRetrySync() {
    // Ponów synchronizację
  }
}
```

## 6. Ustawienia Powiadomień

```javascript
// Pseudokod: Notification Settings
class NotificationSettings {
  constructor(db) {
    this.db = db;
    this.defaults = {
      enableNotifications: true,
      timerNotifications: true,
      taskReminders: true,
      syncNotifications: true,
      achievementNotifications: true,
      soundEnabled: true,
      vibrationEnabled: true,
      reminderTime: 60 // minut
    };
  }

  async getSettings() {
    const settings = await this.db.getSettings('notifications');
    return { ...this.defaults, ...settings };
  }

  async updateSettings(newSettings) {
    await this.db.saveSettings('notifications', newSettings);
    // Poinformuj aplikację o zmianach
    window.dispatchEvent(new CustomEvent('notificationSettingsChanged', {
      detail: newSettings
    }));
  }

  async enableNotifications() {
    if (Notification.permission !== 'granted') {
      await NotificationManager.requestPermission();
    }
    await this.updateSettings({ enableNotifications: true });
  }

  async disableNotifications() {
    await this.updateSettings({ enableNotifications: false });
  }
}
```

## 7. Plan Wdrożenia

### Etap 1: Przygotowanie (Tydzień 1)

1. Projektowanie UI dla ustawień powiadomień
2. Przygotowanie ikon powiadomień
3. Planowanie typów powiadomień

### Etap 2: Implementacja (Tydzień 2-3)

1. Wdrożenie NotificationManager
2. Wdrożenie obsługi Service Workera
3. Wdrożenie typów powiadomień

### Etap 3: Integracja (Tydzień 4)

1. Integracja z timerManager
2. Integracja z syncService
3. Integracja z ustawieniami

### Etap 4: Testowanie (Tydzień 5)

1. Testy na różnych urządzeniach
2. Testy na różnych przeglądarkach
3. Testy wydajności

## 8. Kompatybilność Przeglądarek

| Przeglądarka | Notification API | Service Worker | Push API |
| :--- | :--- | :--- | :--- |
| **Chrome** | ✓ | ✓ | ✓ |
| **Firefox** | ✓ | ✓ | ✓ |
| **Safari** | ✓ | ✓ | ✓ (iOS 16.4+) |
| **Edge** | ✓ | ✓ | ✓ |
| **Opera** | ✓ | ✓ | ✓ |

## 9. Metryki Sukcesu

- **Czas wyświetlenia powiadomienia:** < 500ms
- **Współczynnik interakcji:** > 30% powiadomień
- **Satysfakcja użytkowników:** > 4.5/5 gwiazdek
- **Adopcja:** > 60% użytkowników z włączonymi powiadomieniami
