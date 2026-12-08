# Resumen presupuestario de un usuario para un mes: cuánto gastó, cuánto le
# queda, cuántos días faltan para fin de mes y cuánto puede gastar por día.
#
# Antes este cálculo vivía como métodos privados de ExpensesController. Se
# extrajo a un service object para reutilizarlo en el dashboard y probarlo
# de forma aislada.
class ResumenMensual
  def initialize(usuario, fecha = Date.current)
    @usuario = usuario
    @fecha = fecha
  end

  def call
    {
      total_gastado: total_gastado,
      saldo_actual: saldo,
      dias_restantes_mes: dias_restantes,
      presupuesto_diario: presupuesto_diario
    }
  end

  def total_gastado
    @total_gastado ||= @usuario.expenses.for_month(@fecha).sum(:amount)
  end

  def saldo
    @saldo ||= @usuario.saldo_actual(@fecha)
  end

  def dias_restantes
    (Date.current.end_of_month - Date.current).to_i + 1
  end

  def presupuesto_diario
    return nil if saldo.nil? || !dias_restantes.positive?

    saldo / dias_restantes
  end
end
