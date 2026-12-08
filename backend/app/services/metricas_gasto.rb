# Métricas del dashboard de un estudiante para un mes: resumen del saldo,
# gasto por día, por categoría, locales donde más gasta y proyección del gasto
# a fin de mes con una alerta si va a superar su monto mensual.
class MetricasGasto
  def initialize(usuario, fecha = Date.current)
    @usuario = usuario
    @fecha = fecha
  end

  def call
    resumen = ResumenMensual.new(@usuario, @fecha)

    {
      mes: @fecha.strftime("%Y-%m"),
      monto_mensual: @usuario.monthly_balance,
      resumen: resumen.call,
      cantidad_gastos: gastos.count,
      gasto_promedio: gastos.average(:amount)&.round,
      por_dia: por_dia,
      por_categoria: por_categoria,
      top_locales: top_locales,
      proyeccion: proyeccion(resumen.total_gastado)
    }
  end

  private

  def gastos
    @gastos ||= @usuario.expenses.for_month(@fecha)
  end

  def por_dia
    gastos.group(:spent_on).order(:spent_on).sum(:amount)
          .map { |dia, total| { dia: dia, total: total } }
  end

  def por_categoria
    gastos.left_joins(:menu_item)
          .group(Arel.sql("COALESCE(menu_items.category, 'Otros')"))
          .sum(:amount)
          .sort_by { |_, total| -total }
          .map { |categoria, total| { categoria: categoria, total: total } }
  end

  def top_locales
    gastos.joins(menu_item: :restaurant)
          .group("restaurants.name")
          .sum(:amount)
          .sort_by { |_, total| -total }
          .first(3)
          .map { |local, total| { local: local, total: total } }
  end

  # Proyecta el gasto del mes según el promedio diario de los días transcurridos.
  def proyeccion(total_gastado)
    dias_mes = @fecha.end_of_month.day
    transcurridos = mes_actual? ? Date.current.day : dias_mes
    estimado = (total_gastado.to_f / transcurridos * dias_mes).round

    {
      gasto_estimado_fin_de_mes: estimado,
      supera_monto_mensual: @usuario.monthly_balance.present? && estimado > @usuario.monthly_balance
    }
  end

  def mes_actual?
    @fecha.beginning_of_month == Date.current.beginning_of_month
  end
end
