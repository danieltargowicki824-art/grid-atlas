# GRID ATLAS

Platforma B2B do analizy energetyki, infrastruktury i inwestycji.
Pierwszy rynek: Polska, architektura docelowo na kolejne kraje.

## Co działa (prototyp lokalny, 2026-12-11)

- 200 najnowszych ogłoszeń z TED dla wybranych kodów CPV
- wyszukiwarka i filtry rodzaju inwestycji
- terminy ofert i lista otwartych przetargów
- eksport do CSV

## Znane ograniczenia

- brak bazy danych i historii, dane pobierane przy każdym otwarciu strony
- rodzaj i dopasowanie do energetyki są automatyczne i mogą się mylić
- część ogłoszeń nie ma terminu w pobieranych polach, filtr "Tylko otwarte" je ukrywa
- brak kont użytkowników; nie udostępniać publicznie

## Uruchomienie

    cd C:\GRID-ATLAS\apps\web
    npm.cmd install
    npm.cmd run dev

Strona: http://localhost:3000. Testy: npm.cmd test

## Zasady

- Każda informacja ma źródło i datę pobrania.
- Nie tworzymy zmyślonych danych.
- Sekrety i pliki .env nie trafiają do repozytorium.