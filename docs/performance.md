# Optimización de performance: ventas del locatario

**Tarea:** SCRUM-297 · **Endpoint:** `GET /api/v1/restaurants/ventas`

Resumen: el tiempo de respuesta promedio bajó de **4.640 ms a 151 ms** (30 veces más rápido, −96,7 %) y el tamaño de la respuesta, de **100 KB a 2,7 KB**.

## 1. Problema

El locatario consulta las ventas de su local en la app móvil (pantalla "Mis ventas"). Con un volumen realista de datos, el endpoint tardaba **más de 4,5 segundos** en responder.

## 2. Análisis

**Entorno de medición:** backend en desarrollo en WSL (Ubuntu 24.04) con PostgreSQL local. La tarea `bin/rails rendimiento:datos` crea 50 estudiantes con 20 consumos cada uno, así que el locatario demo queda con **1.002 ventas**.

**Herramientas:** logs de Rails en desarrollo y un test automatizado que cuenta las consultas SQL.

Se encontraron dos problemas:

1. **Consultas N+1.** El endpoint cargaba las ventas en una consulta y luego, al armar el JSON de cada venta, ejecutaba **dos consultas más por venta**: una para el plato (`consumo.menu_item`) y otra para su local (`menu_item.restaurant`). Con 1.002 ventas eso suma unas **2.000 consultas por petición**. En el log se ven cientos de líneas `MenuItem Load` y `Restaurant Load` repetidas:

   ![Log con N+1](performance/antes-log-n-mas-1.png)

   El test `ventas usa un número fijo de consultas sin importar cuántas ventas haya` lo confirmó: con 1 venta el endpoint hacía 5 consultas y con 6 ventas, 15.

2. **Sin paginación.** El endpoint devolvía todas las ventas en cada respuesta (100 KB con 1.002 ventas), y la respuesta crecía sin límite.

Código inicial:

```ruby
def ventas
  consumos = Expense.joins(menu_item: :restaurant)
                    .where(restaurants: { user_id: current_user.id })
                    .order(spent_on: :desc, created_at: :desc)

  render json: {
    ventas: consumos.map { |c| venta_json(c) },   # venta_json usa menu_item y restaurant
    total: consumos.sum(:amount)
  }
end
```

## 3. Solución

1. **`includes(menu_item: :restaurant)`**: precarga los platos y locales de todas las ventas en la misma consulta. El número de consultas pasa a ser **constante**, sin importar cuántas ventas haya.
2. **Paginación con `page` y `per_page`**: 20 ventas por defecto y 100 como máximo. La respuesta incluye un bloque `paginacion` (página, ventas por página, total de ventas y total de páginas). El campo `total` sigue sumando **todas** las ventas, no solo las de la página.

```ruby
pagina_actual = consumos.includes(menu_item: :restaurant)
                        .order(spent_on: :desc, created_at: :desc, id: :desc)
                        .offset((pagina - 1) * por_pagina)
                        .limit(por_pagina)
```

Tests agregados en `test/controllers/api/v1/restaurants_test.rb`:
- Número de consultas constante (detecta cualquier N+1 que vuelva a aparecer).
- Paginación con `page` y `per_page`, y los límites (20 por defecto, 100 como máximo).

## 4. Resultado

Medición con **Postman Collection Runner**, **30 iteraciones** de `GET /restaurants/ventas`, sin delay. Colección: [`docs/postman/BalanceFood-performance.postman_collection.json`](postman/BalanceFood-performance.postman_collection.json).

| Métrica | Antes | Después | Mejora |
|---|---|---|---|
| Tiempo de respuesta promedio | **4.640 ms** | **151 ms** | 30,7× más rápido (−96,7 %) |
| Tamaño de la respuesta | 100,1 KB | 2,7 KB | −97,3 % |
| Consultas SQL por petición | ~2.000 | 5 | constante |
| Duración de las 30 iteraciones | 2 min 22 s | 7,5 s | |

**Antes:**

![Postman antes](performance/antes-runner.png)

**Después:**

![Postman después](performance/despues-runner.png)

![Log después](performance/despues-log.png)

**Cómo reproducir la medición:**

```bash
cd backend
bin/rails db:seed
bin/rails rendimiento:datos
bin/rails server
```

Después, en Postman: importar la colección → **Run collection** → solo "Ventas del locatario" (el token se obtiene antes con "Login locatario") → 30 iteraciones.

**Impacto en los clientes:** la app móvil recibe las 20 ventas más recientes y el total vendido completo. Las páginas siguientes se piden con `?page=2`.