# Specyfikacja Techniczna: Backend i Synchronizacja Danych

**Projekt:** TimeApp®️ - Faza II Rozwoju
**Cel:** Umożliwienie pracy na wielu urządzeniach poprzez opcjonalną, szyfrowaną synchronizację danych.

## 1. Architektura Systemu

### 1.1 Obecna Architektura (PWA, Wersja Wdrożeniowa)

Aplikacja TimeApp®️ jest w pełni funkcjonalną Progressive Web App (PWA) z następującymi cechami:

- **Przechowywanie danych:** IndexedDB (Local Storage) w przeglądarce użytkownika
- **Synchronizacja:** Brak (offline-first, dane przechowywane lokalnie)
- **Bezpieczeństwo:** Pełna prywatność danych (żadne dane nie opuszczają urządzenia użytkownika)
- **Dostępność:** Offline-first, działa bez połączenia internetowego

### 1.2 Proponowana Architektura (Po Wdrożeniu Backendu)

```
┌─────────────────────────────────────────────────────────────┐
│                      Urządzenie Użytkownika                 │
│  ┌─────────────────────────────────────────────────────────┐│
│  │  TimeApp®️ PWA (Frontend)                               ││
│  │  - React/Vue komponenty                                ││
│  │  - IndexedDB (Local Storage)                           ││
│  │  - Offline-first logika                                ││
│  └─────────────────────────────────────────────────────────┘│
│           │                                                  │
│           │ (Opcjonalna Synchronizacja)                    │
│           ▼                                                  │
│  ┌─────────────────────────────────────────────────────────┐│
│  │  Sync Engine (Conflict Resolution, Encryption)         ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
           │
           │ HTTPS/WSS
           │
┌──────────▼──────────────────────────────────────────────────┐
│              Backend Server (Node.js/Express)               │
│  ┌─────────────────────────────────────────────────────────┐│
│  │  API Endpoints (REST/GraphQL)                          ││
│  │  - /api/sync/pull                                      ││
│  │  - /api/sync/push                                      ││
│  │  - /api/auth/login                                     ││
│  │  - /api/auth/register                                  ││
│  └─────────────────────────────────────────────────────────┘│
│  ┌─────────────────────────────────────────────────────────┐│
│  │  Sync Service (Conflict Resolution, Versioning)        ││
│  │  - Timestamp-based versioning                          ││
│  │  - Last-Write-Wins (LWW) strategy                      ││
│  │  - Operational Transformation (OT) dla zaawansowanych  ││
│  └─────────────────────────────────────────────────────────┘│
│  ┌─────────────────────────────────────────────────────────┐│
│  │  Encryption Service                                    ││
│  │  - End-to-End Encryption (E2EE)                        ││
│  │  - AES-256-GCM dla danych                              ││
│  │  - HMAC-SHA256 dla integralności                       ││
│  └─────────────────────────────────────────────────────────┘│
└──────────┬──────────────────────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────────────────────────┐
│              Baza Danych (PostgreSQL/MongoDB)               │
│  - Szyfrowane dane użytkownika                              │
│  - Wersjonowanie zmian (Change Log)                         │
│  - Backup i Recovery                                        │
└─────────────────────────────────────────────────────────────┘
```

## 2. Komponenty Systemu

### 2.1 Frontend Sync Engine

Logika synchronizacji na stronie klienta (JavaScript):

```javascript
// Pseudokod: Frontend Sync Engine
class SyncEngine {
  constructor(db, apiClient, encryptionService) {
    this.db = db; // IndexedDB
    this.api = apiClient;
    this.encryption = encryptionService;
    this.syncQueue = []; // Kolejka zmian do wysłania
    this.lastSyncTimestamp = null;
  }

  // Wysłanie zmian na serwer (push)
  async pushChanges() {
    const changes = await this.db.getUnsynced();
    if (changes.length === 0) return;

    const encryptedChanges = await this.encryption.encryptBatch(changes);
    const response = await this.api.post('/api/sync/push', {
      changes: encryptedChanges,
      clientId: this.getClientId(),
      timestamp: Date.now()
    });

    if (response.ok) {
      await this.db.markAsSynced(changes);
      this.lastSyncTimestamp = response.timestamp;
    }
  }

  // Pobranie zmian z serwera (pull)
  async pullChanges() {
    const response = await this.api.post('/api/sync/pull', {
      lastSync: this.lastSyncTimestamp,
      clientId: this.getClientId()
    });

    const decryptedChanges = await this.encryption.decryptBatch(
      response.changes
    );

    // Rozwiązanie konfliktów
    const resolved = await this.resolveConflicts(decryptedChanges);
    await this.db.applyChanges(resolved);
    this.lastSyncTimestamp = response.timestamp;
  }

  // Rozwiązanie konfliktów (Last-Write-Wins)
  async resolveConflicts(remoteChanges) {
    const localChanges = await this.db.getUnsynced();
    const resolved = [];

    for (const remote of remoteChanges) {
      const local = localChanges.find(c => c.id === remote.id);
      
      if (!local) {
        resolved.push(remote); // Brak konfliktu
      } else if (remote.timestamp > local.timestamp) {
        resolved.push(remote); // Zdalna zmiana jest nowsza
      } else {
        resolved.push(local); // Lokalna zmiana jest nowsza
      }
    }

    return resolved;
  }

  // Periodyczna synchronizacja
  startAutoSync(interval = 30000) {
    setInterval(() => {
      this.pushChanges();
      this.pullChanges();
    }, interval);
  }
}
```

### 2.2 Backend API

Endpoints do synchronizacji:

```javascript
// Pseudokod: Backend API (Node.js/Express)

// POST /api/sync/push - Wysłanie zmian z klienta
app.post('/api/sync/push', authenticate, async (req, res) => {
  const { changes, clientId, timestamp } = req.body;
  const userId = req.user.id;

  try {
    // Deszyfrowanie zmian
    const decrypted = await decryptChanges(changes, userId);

    // Walidacja zmian
    validateChanges(decrypted);

    // Zapisanie zmian w bazie danych
    const result = await db.saveChanges(userId, decrypted, {
      clientId,
      timestamp,
      version: generateVersion()
    });

    // Zwrócenie potwierdzenia
    res.json({
      ok: true,
      timestamp: Date.now(),
      version: result.version
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// POST /api/sync/pull - Pobranie zmian dla klienta
app.post('/api/sync/pull', authenticate, async (req, res) => {
  const { lastSync, clientId } = req.body;
  const userId = req.user.id;

  try {
    // Pobranie zmian od ostatniej synchronizacji
    const changes = await db.getChangesSince(userId, lastSync);

    // Szyfrowanie zmian dla klienta
    const encrypted = await encryptChanges(changes, userId);

    res.json({
      ok: true,
      changes: encrypted,
      timestamp: Date.now()
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// GET /api/sync/status - Status synchronizacji
app.get('/api/sync/status', authenticate, async (req, res) => {
  const userId = req.user.id;
  const status = await db.getSyncStatus(userId);

  res.json({
    lastSync: status.lastSync,
    pendingChanges: status.pendingChanges,
    conflictCount: status.conflictCount
  });
});
```

### 2.3 Szyfrowanie End-to-End (E2EE)

Implementacja szyfrowania na stronie klienta:

```javascript
// Pseudokod: Encryption Service (TweetNaCl.js lub libsodium.js)

class EncryptionService {
  constructor() {
    this.publicKey = null;
    this.secretKey = null;
  }

  // Generowanie pary kluczy (raz na urządzenie)
  async generateKeyPair() {
    const keyPair = nacl.box.keyPair();
    this.publicKey = keyPair.publicKey;
    this.secretKey = keyPair.secretKey;

    // Przechowywanie w bezpiecznym magazynie (np. IndexedDB z hasłem)
    await this.storeKeyPair(keyPair);
  }

  // Szyfrowanie danych
  async encryptData(data, serverPublicKey) {
    const nonce = nacl.randomBytes(nacl.box.nonceLength);
    const plaintext = JSON.stringify(data);
    const encrypted = nacl.box(
      nacl.util.decodeUTF8(plaintext),
      nonce,
      serverPublicKey,
      this.secretKey
    );

    return {
      ciphertext: nacl.util.encodeBase64(encrypted),
      nonce: nacl.util.encodeBase64(nonce),
      publicKey: nacl.util.encodeBase64(this.publicKey)
    };
  }

  // Deszyfrowanie danych
  async decryptData(encrypted, senderPublicKey) {
    const ciphertext = nacl.util.decodeBase64(encrypted.ciphertext);
    const nonce = nacl.util.decodeBase64(encrypted.nonce);

    const decrypted = nacl.box.open(
      ciphertext,
      nonce,
      senderPublicKey,
      this.secretKey
    );

    if (!decrypted) {
      throw new Error('Decryption failed');
    }

    return JSON.parse(nacl.util.encodeUTF8(decrypted));
  }
}
```

## 3. Strategie Rozwiązywania Konfliktów

### 3.1 Last-Write-Wins (LWW)

Najprostsza strategia, domyślna dla TimeApp®️:

- Każda zmiana ma timestamp
- W przypadku konfliktu, zmiana z najnowszym timestampem wygrywa
- Szybka, ale może prowadzić do utraty danych w rzadkich przypadkach

### 3.2 Operational Transformation (OT)

Zaawansowana strategia dla przyszłych wersji:

- Transformacja operacji na podstawie historii zmian
- Zachowuje intencję każdej operacji
- Bardziej złożona, ale bardziej dokładna
- Używana przez Google Docs

### 3.3 CRDT (Conflict-free Replicated Data Types)

Alternatywna strategia dla przyszłych wersji:

- Matematyczne struktury danych zaprojektowane do rozproszonej synchronizacji
- Automatyczne rozwiązywanie konfliktów
- Biblioteki: Yjs, Automerge

## 4. Plan Wdrożenia (Faza II)

### Etap 1: Przygotowanie (Tydzień 1-2)

1. Wybór technologii backendu (Firebase, Supabase, lub custom Node.js)
2. Projektowanie schematu bazy danych
3. Implementacja autentykacji (OAuth2, JWT)
4. Konfiguracja szyfrowania E2EE

### Etap 2: Implementacja Backend (Tydzień 3-4)

1. Wdrożenie API synchronizacji (push/pull)
2. Implementacja Sync Service
3. Wdrożenie Encryption Service
4. Testy integracyjne

### Etap 3: Integracja Frontend (Tydzień 5-6)

1. Wdrożenie Frontend Sync Engine
2. Integracja z istniejącym kodem aplikacji
3. Testy synchronizacji
4. Obsługa offline/online transitions

### Etap 4: Testowanie i Optymalizacja (Tydzień 7-8)

1. Testy wydajności
2. Testy bezpieczeństwa
3. Testy konfliktów
4. Optymalizacja przepustowości

## 5. Technologie Rekomendowane

| Komponent | Opcja 1 | Opcja 2 | Opcja 3 |
| :--- | :--- | :--- | :--- |
| **Backend** | Firebase Realtime DB | Supabase (PostgreSQL) | Node.js + Express + PostgreSQL |
| **Autentykacja** | Firebase Auth | Supabase Auth | Auth0 / JWT |
| **Szyfrowanie** | TweetNaCl.js | libsodium.js | tweetnacl-js |
| **Baza Danych** | Firestore | PostgreSQL | MongoDB |
| **Hosting** | Firebase Hosting | Vercel / Railway | AWS / DigitalOcean |

## 6. Bezpieczeństwo i Prywatność

### 6.1 Zasady Bezpieczeństwa

1. **End-to-End Encryption:** Wszystkie dane są szyfrowane na urządzeniu użytkownika, serwer nie ma dostępu do danych w czystej postaci.
2. **Zero-Knowledge Architecture:** Serwer nie zna haseł użytkowników ani kluczy szyfrowania.
3. **HTTPS/TLS:** Wszystkie komunikacje sieciowe są szyfrowane.
4. **Rate Limiting:** Ochrona przed atakami brute-force.
5. **Input Validation:** Walidacja wszystkich danych wejściowych.

### 6.2 Compliance

- **GDPR:** Pełna zgodność z RODO (prawo do usunięcia, przenoszenia danych)
- **CCPA:** Zgodność z kalifornijskim prawem o prywatności
- **Lokalne przepisy:** Zgodność z polskim prawem o ochronie danych

## 7. Metryki Sukcesu

- **Czas synchronizacji:** < 2 sekundy dla typowego zestawu zmian
- **Niezawodność:** 99.9% uptime backendu
- **Bezpieczeństwo:** 0 naruszeń bezpieczeństwa
- **Adopcja:** > 50% użytkowników korzystających z synchronizacji w ciągu 3 miesięcy
- **Satysfakcja użytkowników:** > 4.5/5 gwiazdek w recenzjach
