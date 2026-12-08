require "test_helper"

class ResumenMensualTest < ActiveSupport::TestCase
  setup do
    @natalia = users(:natalia) # monto mensual 32000 y un gasto de 3500 este mes
  end

  test "calcula total gastado y saldo del mes" do
    resumen = ResumenMensual.new(@natalia).call

    assert_equal 3500, resumen[:total_gastado]
    assert_equal 28500, resumen[:saldo_actual]
  end

  test "el presupuesto diario reparte el saldo en los días que quedan" do
    resumen = ResumenMensual.new(@natalia).call

    assert resumen[:dias_restantes_mes].positive?
    assert_equal 28500 / resumen[:dias_restantes_mes], resumen[:presupuesto_diario]
  end

  test "sin monto mensual no hay saldo ni presupuesto diario" do
    @natalia.update_column(:monthly_balance, nil)

    resumen = ResumenMensual.new(@natalia).call

    assert_nil resumen[:saldo_actual]
    assert_nil resumen[:presupuesto_diario]
  end

  test "no cuenta los gastos de otros meses" do
    resumen = ResumenMensual.new(@natalia, Date.current.prev_month).call

    assert_equal 0, resumen[:total_gastado]
  end
end
