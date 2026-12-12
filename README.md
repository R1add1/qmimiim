# QmimiIm – krahasimi i çmimeve të supermarketeve në Kosovë

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind 4 · Supabase (PostgreSQL, Auth, Storage, RLS).
Gjithë ndërfaqja është në shqip; çmimet në EUR.

## Dy mënyra pune

| Mënyra | Kur aktivizohet | Çfarë punon |
|---|---|---|
| **DEMO** | pa variabla Supabase | Të gjitha faqet publike, kërkimi, filtrimi sipas komunës, krahasimi, ofertat, lista (ruhet në browser), shporta më e lirë. Të dhënat janë **fiktive** dhe shfaqen me banderolë DEMO. Hyrja/regjistrimi dhe admini kërkojnë Supabase. |
| **Supabase** | me `.env.local` | Gjithçka: llogari, të preferuara, alarme, njoftime, lista në llogari, admin CRUD, import CSV/Excel. |

## Nisja lokale (DEMO)

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # teste: shporta, qyteti, importi
```

## Lidhja me Supabase

1. Krijo projekt në supabase.com. Kopjo `.env.example` në `.env.local` dhe plotëso URL + anon key (Project Settings → API).
2. Ekzekuto në SQL Editor, sipas radhës: `supabase/migrations/0001_schema.sql`, `0002_rls.sql`, pastaj (opsionale, vetëm për demonstrim) `supabase/seed.sql`.
   Pa seed, ekzekuto vetëm pjesën për `cities` dhe `product_categories` (38 komunat dhe kategoritë janë në seed; ose importo nga admini).
3. Storage: krijo bucket-et publike `logos` dhe `product-images`, pastaj aktivizo politikat e komentuara në fund të `0002_rls.sql`.
4. Auth → URL Configuration: shto `http://localhost:3000/auth/callback` (dhe URL-në e prodhimit) te Redirect URLs.
5. Bëhu admin: regjistrohu në faqe, pastaj në SQL Editor:
   ```sql
   insert into admin_roles (user_id, role) select id, 'admin' from auth.users where email = 'ti@shembull.com';
   ```
6. `npm run dev` → `/admin`.

Seed-i rigjenerohet me `npm run seed:gen`. **Të dhënat e seed-it janë DEMO; fshiji para se të futësh çmime reale** (`delete from product_prices where source='demo'` etj.).

## Veçoritë e reja (UI/UX)

- Kërkim me sugjerime (autocomplete) dhe skanim barkodi me kamerë (kur e mbështet shfletuesi).
- Modaliteti i errët (butoni në header), skeleton gjatë ngarkimit, PWA (manifest, pa service worker).
- "Më afër meje" te harta, "Rruga më e lirë" (çdo produkt aty ku është më lirë), shtyp / WhatsApp / ndaj linkun e listës.
- Shigjeta ↓ kur çmimi ka rënë, çmimi mesatar dhe krahasimi sipas degës te faqja e produktit.
- Pikat zyrtare nga faqet e marketeve: `data/official-locations.json` (Interex 34, SPAR 9 nga 10; Viva Fresh dhe Meridian nuk publikojnë listë për çdo dyqan; ETC dhe Albi nuk janë kontrolluar ende). Për koordinata reale: `npm run osm:fetch`.

## Struktura

```
src/app/            faqet (/, produktet, marketet, ofertat, krahaso, lista, login…, profili, admin)
src/app/api/basket  API publike për shportën (POST) – e ripërdorshme nga aplikacioni mobil
src/app/api/admin/import  importi CSV/Excel (vetëm admin)
src/lib/compare.ts  logjika e krahasimit, filtrimit sipas qytetit, shportës (e testuar)
src/lib/data.ts     ngarkimi i të dhënave: Supabase ose DEMO
src/lib/import.ts   parsimi dhe validimi i importit (i testuar)
src/proxy.ts        rifreskon sesionin, mbron /profili dhe /admin
supabase/migrations skema + RLS
```

## Pikat kryesore të dizajnit

- **Çmimet janë për degë**, jo për zinxhir (`product_prices.branch_id`). Çdo krahasim filtron sipas komunës së zgjedhur; qytetet përzihen vetëm me krahasim kombëtar të kërkuar shprehimisht (`?nacional=1` / "Krahaso kombëtarisht").
- Çdo çmim ka datë përditësimi, burim dhe status verifikimi; çmimet >14 ditë ose të pa-verifikuara shënohen.
- Shporta: produktet që mungojnë **nuk llogariten si €0**; degët e paplota shfaqen veçmas me listën e mungesave.
- Triggerat në DB ruajnë historinë e çmimeve dhe krijojnë njoftime kur ulet çmimi për përdoruesit me alarm.
- Siguria: RLS në të gjitha tabelat; përdoruesit normalë nuk shkruajnë në katalog; admini verifikohet edhe në server edhe nga RLS; importi përdor sesionin e adminit (jo service-role).
- Aplikacioni mobil (Expo) mund të përdorë të njëjtën bazë Supabase dhe `/api/basket`.

## Import CSV/Excel

Admin → "Import CSV/Excel". Kolonat: `barkodi*, supermarketi*, qyteti*, cmimi*, dega, cmimi_i_meparshem, emri, marka, kategoria, madhesia, njesia`. Shembull: `public/import-shembull.csv`. Fillimisht "Valido" (pa ruajtur, raport gabimesh sipas rreshtit), pastaj "Importo".

## Harta dhe pikat reale të marketeve

Faqja `/harta` shfaq degët në hartë (Leaflet + OpenStreetMap). Pikat reale merren nga OpenStreetMap (të dhëna të hapura, ODbL), jo nga scraping i faqeve të marketeve:

```bash
npm run osm:fetch    # shkarkon supermarketet e Kosovës -> data/osm-branches.json (duhet internet)
npm run dev          # /harta tani shfaq pikat reale
npm run osm:sql      # (opsionale) krijon supabase/branches-osm.sql për t'i futur në Supabase
```

Shënime: OSM nuk është i plotë (disa degë mund të mungojnë ose të kenë emër/adresë të paplotë); komuna caktohet nga `addr:city` ose nga qendra më e afërt e komunës (përafërsisht). Pikat nuk kanë çmime; çmimet futen veçmas. Pikat e pa-njohura bien te "Markete të tjera".

## Deploy (Vercel)

1. Push në GitHub, importo në Vercel.
2. Vendos `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`.
3. Shto URL-në e prodhimit te Supabase Redirect URLs.
4. `npm run build` duhet të kalojë (është verifikuar).

## Çfarë nuk është ende (për transparencë)

- Nuk ka integrime reale me marketet dhe nuk bëhet scraping. Çmimet hyjnë vetëm nga admini, importet ose feed-e të autorizuara që do t'i lidhësh më vonë (shto një worker që shkruan në `product_prices` me `source='api'|'feed'`).
- Dërgimi i email/push: njoftimet krijohen në DB (`notifications`); dërgimi duhet një worker (p.sh. Supabase Edge Function + Resend/FCM).
- "Produktet më të kërkuara" renditen sipas disponueshmërisë në degë (nuk ka ende statistika kërkimi).
- Aplikacioni ngarkon katalogun në memorie (cache 60s); për dhjetëra mijëra produkte, kalo kërkimin/krahasimin në pyetje SQL/RPC me indekse.
- Lista e kërkuar kishte 36 komuna; u shtuan Shtërpcë dhe Mitrovicë e Veriut për 38 zyrtare. Koordinatat e komunave janë përafërsisht qendrat (përdoren vetëm për "Zbulo lokacionin tim").
- Faqet e adminit për CRUD u testuan vetëm me typecheck/build (jo kundër një projekti Supabase real); skema, triggerat dhe RLS u provuan në Postgres lokal.
