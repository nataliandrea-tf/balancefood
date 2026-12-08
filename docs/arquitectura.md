# Mejora arquitectónica: lógica de negocio en service objects

**Tarea:** SCRUM-XXX · **PR:** #XX

## 1. Problema identificado

El cálculo del resumen presupuestario (total gastado en el mes, saldo disponible, días restantes y presupuesto diario) vivía como métodos privados dentro de `ExpensesController`. Eso tenía tres problemas:

- **Responsabilidades mezcladas:** el controlador, que debería solo recibir la petición y responder, también contenía reglas de negocio.
- **No se podía reutilizar:** el nuevo dashboard de métricas necesitaba exactamente el mismo cálculo. La única forma de usarlo era copiarlo, con el riesgo de que las dos copias dejaran de coincidir.
- **Solo se podía probar a través de HTTP:** para verificar el cálculo había que hacer una petición completa al endpoint.

## 2. Situación inicial

```ruby
# app/controllers/api/v1/expenses_controller.rb (antes)
def index
  # ...
  render json: {
    expenses: gastos.order(spent_on: :desc).map { |g| expense_json(g) },
    summary: resumen(mes || Date.current)
  }
end

private

def resumen(fecha)
  total = current_user.expenses.for_month(fecha).sum(:amount)
  saldo = current_user.saldo_actual(fecha)

  {
    total_gastado: total,
    saldo_actual: saldo,
    dias_restantes_mes: dias_restantes,
    presupuesto_diario: saldo && dias_restantes.positive? ? saldo / dias_restantes : nil
  }
end

def dias_restantes
  (Date.current.end_of_month - Date.current).to_i + 1
end
```

```
ExpensesController ──► (resumen, dias_restantes) ──► User / Expense
```

## 3. Solución aplicada

Se extrajo el cálculo a un **service object**, `app/services/resumen_mensual.rb`: una clase Ruby sin dependencias de HTTP, que recibe el usuario y el mes y devuelve el resumen.

```ruby
# app/controllers/api/v1/expenses_controller.rb (después)
summary: ResumenMensual.new(current_user, mes || Date.current).call
```

El dashboard (`MetricasGasto`) reutiliza el mismo servicio:

```
ExpensesController ─┐
                    ├──► ResumenMensual ──► User / Expense
MetricasGasto ──────┘       ▲
     ▲                      └── test/services/resumen_mensual_test.rb
DashboardController
```

- `ResumenMensual`: resumen presupuestario del mes.
- `MetricasGasto`: métricas del dashboard (gasto por día, por categoría, top locales y proyección), que usa `ResumenMensual`.
- Los controladores solo validan parámetros, llaman al servicio y renderizan.

El refactor no cambia el comportamiento: la respuesta de `GET /expenses` es la misma y los tests existentes del endpoint siguen pasando sin modificaciones.

## 4. Beneficios obtenidos

- **Separación de responsabilidades:** los controladores quedan delgados (HTTP) y las reglas de negocio quedan en `app/services`.
- **Reutilización sin duplicar:** el resumen se calcula en un solo lugar para `GET /expenses` y `GET /dashboard`, así que no pueden mostrar cifras distintas.
- **Pruebas aisladas y rápidas:** `test/services/resumen_mensual_test.rb` prueba el cálculo directamente (saldo, presupuesto diario, usuario sin monto mensual, meses anteriores), sin pasar por HTTP.
- **Cohesión:** cada clase tiene un propósito único y un nombre que lo describe.
