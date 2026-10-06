# DINEO — Taipei

Plataforma web para que un restaurante gestione carta, reservas y panel de personal. El primer local en producción es **Taipei** (cocina peruana, Asturias).

**Stack:** Next.js 15 · React 18 · Tailwind · Postgres (Supabase) · Auth propia (`users` + `sessions`) · Deploy en Vercel.

## Base de datos (tablas)

Postgres en Supabase. El diagrama muestra **solo los nombres de las tablas** y cómo se relacionan (sin columnas).

```mermaid
erDiagram
  users ||--o{ sessions : ""
  users ||--o{ carts : ""
  users ||--o{ reservations : ""
  users ||--o{ posts : ""

  carts ||--o{ cart_items : ""
  dishes ||--o{ cart_items : ""

  reservations ||--o{ reservation_items : ""
  dishes ||--o{ reservation_items : ""
  restaurant_tables ||--o{ reservations : ""

  dishes ||--o{ dish_images : ""
  dishes ||--o{ dish_ingredient_links : ""
  dishes ||--o{ dish_allergen_links : ""
  dishes ||--o{ dish_ingredients : ""
  dishes ||--o{ dish_allergens : ""

  ingredients ||--o{ dish_ingredient_links : ""
  allergens ||--o{ dish_allergen_links : ""

  categories
  restaurant_settings
```

### Listado

| Grupo | Tablas |
|--------|--------|
| Auth | `users`, `sessions` |
| Carta | `categories`, `dishes`, `dish_images`, `ingredients`, `allergens`, `dish_ingredient_links`, `dish_allergen_links`, `dish_ingredients`, `dish_allergens` |
| Pedido | `carts`, `cart_items` |
| Reservas | `reservations`, `reservation_items`, `restaurant_tables`, `restaurant_settings` |
| Contenido | `posts` |

> Schema SQL de referencia: [`database/schema.sql`](database/schema.sql). Fotos en Supabase Storage (`dishes`, `avatars`, `blog`), no en tablas BLOB.

## Arranque local

```bash
npm install
npm run dev
```

Copia `.env.example` → `.env.local` y define `DATABASE_URL`, `SESSION_SECRET` y las claves de Storage. Abre [http://localhost:3000](http://localhost:3000).
