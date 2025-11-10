# TimeApp®️ - Poradnik i FAQ

Witamy w zaktualizowanej wersji TimeApp®️! Poniżej znajdziesz najważniejsze informacje dotyczące nowych funkcji i poprawek.

## 1. Eksport faktur do PDF z wielojęzycznością

Wprowadziliśmy nową, niezawodną funkcję eksportu faktur do pliku PDF, która odwzorowuje załączony przez Ciebie wzór.

### Jak wyeksportować fakturę?

1. Przejdź do sekcji **Faktury** w menu.
2. Wybierz fakturę, którą chcesz wyeksportować.
3. Kliknij przycisk **Eksportuj** (lub **Download PDF** w widoku szczegółów faktury).
4. System automatycznie wygeneruje plik PDF zgodny z nowym wzorem.

### Wielojęzyczność faktur

Faktury mogą być generowane w jednym z czterech języków: **polskim (pl)**, **angielskim (en)**, **niemieckim (de)** lub **hiszpańskim (es)**.

**Jak zmienić język faktury?**

Język faktury jest powiązany z **aktualnie wybranym językiem interfejsu aplikacji**. Aby wyeksportować fakturę w innym języku:

1. Przejdź do **Ustawienia** (Settings).
2. W sekcji **Ustawienia ogólne** (General Settings) zmień **Język** (Language) na pożądany (np. Deutsch).
3. Wróć do sekcji **Faktury** i wyeksportuj dokument. Wszystkie stałe elementy tekstowe na fakturze (nagłówki kolumn, etykiety) zostaną przetłumaczone.

## 2. Instalacja PWA (Progressive Web App)

Aplikacja TimeApp®️ jest teraz w pełni funkcjonalną PWA, co pozwala na instalację jej bezpośrednio na Twoim urządzeniu (komputerze, telefonie, tablecie) i korzystanie z niej jak z natywnej aplikacji, w tym w trybie offline.

### Jak zainstalować aplikację?

1. **Powiadomienie o instalacji:** Po wejściu na stronę aplikacji, w zależności od przeglądarki, powinieneś zobaczyć małe powiadomienie lub ikonę instalacji (zazwyczaj w pasku adresu, np. ikonę plusa lub komputera ze strzałką).
2. **Instalacja z Ustawień:** Możesz również przejść do **Ustawienia** (Settings) i w sekcji **Aplikacja PWA** (PWA Application) kliknąć przycisk **📲 Zainstaluj TimeApp®️**.
3. Postępuj zgodnie z instrukcjami przeglądarki, aby zakończyć instalację.

## 3. Aktualizacja tłumaczeń

Wszystkie tłumaczenia dla języków **pl, en, de, es** zostały zaktualizowane i ujednolicone.

## 4. Poprawa kolorystyki formularzy

Poprawiono kontrast i widoczność pól do wprowadzania danych w formularzach, zwłaszcza w trybie ciemnym, aby zapewnić lepszą czytelność.

---

## FAQ (Często zadawane pytania)

**Q: Czy mogę używać aplikacji offline?**
**A:** Tak, po zainstalowaniu jako PWA, aplikacja może działać w trybie offline. Dane są synchronizowane, gdy tylko odzyskasz połączenie z internetem.

**Q: Gdzie znajdę dokumentację techniczną?**
**A:** Dokumentacja techniczna dla deweloperów jest dostępna w plikach źródłowych. Ten plik (`tutorial.md`) służy jako poradnik dla użytkownika końcowego.

**Q: Czy mogę dodać więcej języków do faktur?**
**A:** Tak, wystarczy dodać nowy plik `.json` z tłumaczeniami w katalogu `timeapp/dist/assets/` i zaktualizować listę dostępnych języków w głównym pliku aplikacji.

**Q: Co zrobić, jeśli nie widzę powiadomienia o instalacji PWA?**
**A:** Upewnij się, że używasz nowoczesnej przeglądarki (Chrome, Edge, Firefox, Safari) i spróbuj zainstalować aplikację bezpośrednio z sekcji **Ustawienia** (Settings).
