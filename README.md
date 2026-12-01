# Dzikość oglądania

Statyczna strona galerii z panelem administratora opartym o Supabase.

## Pliki
- `index.html` — publiczna galeria
- `admin.html` — panel administratora (adres: `/admin.html`)
- `config.js` — publiczny URL i publishable key Supabase
- `app.js`, `admin.js`, `style.css` — logika i wygląd

## Supabase
Projekt używa tabeli `public.artworks` i publicznego bucketu Storage `artworks`. W panelu można przesłać obraz (maks. 10 MB) i ustawić termin publikacji. RLS musi ograniczać zapis do użytkowników z `app_metadata.role = admin`.

Aby włączyć konto administratora:
1. Utwórz użytkownika w Supabase Authentication → Users.
2. W SQL Editor ustaw rolę:
   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
   where email = 'lukmar000022@gmail.com';
   ```
3. Wyloguj się i zaloguj ponownie, aby odświeżyć token.

## Logo i licznik
W nagłówku jest tymczasowy znak typograficzny. Należy zastąpić go przesłanym logo, gdy będzie dostępne w repozytorium. Publiczne RLS obecnie pokazuje tylko opublikowane obrazy; licznik do przyszłej publikacji wymaga bezpiecznego publicznego endpointu zwracającego wyłącznie termin kolejnej publikacji.


## Licznik wyświetleń obrazów
Publiczna galeria wywołuje funkcję RPC `public.increment_artwork_view(uuid)` dla każdego opublikowanego obrazu. Funkcja zwiększa licznik po stronie bazy i zwraca nową wartość. Kolumna `views` oraz funkcja muszą zostać utworzone jednorazowo w Supabase SQL Editor. Instrukcja jest w pliku `supabase-views.sql`.
