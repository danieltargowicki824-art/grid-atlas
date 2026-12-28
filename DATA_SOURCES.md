# DATA_SOURCES.md — Etap 0 (status roboczy, wymaga ręcznej weryfikacji)

- PSE (`pse_load`): ostatni znany dzień w audycie `2026-12-28` (`fresh`) — zweryfikuj licencję i limity.
- BZP / TED: status `do sprawdzenia` (data testu, próbka, kody CPV).
- GUS BDL: status `do sprawdzenia`.
- GUGiK / Geoportal: status `do sprawdzenia` (WMS vs WFS).
- KRS / REGON: status `do sprawdzenia`.

## Master Prompt 01 — Status źródeł i polityka braków

| Źródło / Domena | Zastosowanie (PV / wiatr / BESS / hybryda) | Zakres i rozdzielczość | Status (dostępność / licencja / limity) | Polityka braków |
| :--- | :--- | :--- | :--- | :--- |
| **PSE** | Bilans KSE, profil dobowy/okresowy | Kraj / węzły (zgodnie z feedem) | Zweryfikować aktualny limit i retencję | `null` + `brak_danych` |
| **GUS BDL** | Demografia, wskaźniki gminne/powiatowe | TERYT (województwo / powiat / gmina) | Zweryfikować klucze API i opóźnienie publikacji | `null` + `brak_danych` |
| **BZP / TED** | Postępowania i zamówienia | Ogłoszenia / podmioty | Zweryfikować filtry i limity zapytań | `null` + `brak_danych` |
| **Geoportal / MPZP / WZ** | Działki, planowanie, ograniczenia GIS | `obszar_dzialka` / gmina TERYT | Nie zakładać pełnego API; odnotować warstwy WMS/WFS/brak | `brak_danych` + `needs_review` |
| **KRS / REGON** | Weryfikacja podmiotów | Rejestry spółek | Zweryfikować dostęp komercyjny i limity | `brak_danych` |

- Roczny deficyt energii nie oznacza dostępności przyłącza ani rentowności projektu.
- Brak danych nigdy nie jest zastępowany zerem (`0`); każda metryka wymaga źródła, daty, jednostki, zakresu geograficznego i statusu z `lib/energy-contract.ts`.
