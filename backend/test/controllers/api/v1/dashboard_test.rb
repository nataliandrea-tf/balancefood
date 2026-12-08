require "test_helper"

module Api
  module V1
    class DashboardTest < ActionDispatch::IntegrationTest
      test "dashboard requiere autenticacion" do
        get "/api/v1/dashboard"

        assert_response :unauthorized
      end

      test "dashboard entrega las métricas del mes del usuario" do
        get "/api/v1/dashboard", headers: auth_header(users(:natalia))

        assert_response :success
        cuerpo = response.parsed_body
        assert_equal Date.current.strftime("%Y-%m"), cuerpo["mes"]
        assert_equal 32000, cuerpo["monto_mensual"]
        assert_equal 3500, cuerpo["resumen"]["total_gastado"]
        assert_equal 1, cuerpo["cantidad_gastos"]
        assert_equal [ { "categoria" => "Almuerzo", "total" => 3500 } ], cuerpo["por_categoria"]
        assert_equal [ { "local" => "Casino Central", "total" => 3500 } ], cuerpo["top_locales"]
        assert_equal 1, cuerpo["por_dia"].size
        assert_includes cuerpo["proyeccion"].keys, "supera_monto_mensual"
      end

      test "los gastos sin plato quedan en la categoría Otros" do
        Expense.create!(user: users(:natalia), amount: 1000, spent_on: Date.current)

        get "/api/v1/dashboard", headers: auth_header(users(:natalia))

        categorias = response.parsed_body["por_categoria"].map { |c| c["categoria"] }
        assert_includes categorias, "Otros"
      end

      test "no incluye gastos de otros usuarios" do
        get "/api/v1/dashboard", headers: auth_header(users(:admin))

        assert_response :success
        assert_equal 0, response.parsed_body["cantidad_gastos"]
        assert_empty response.parsed_body["top_locales"]
      end

      test "month malformado responde 400" do
        get "/api/v1/dashboard", params: { month: "julio" }, headers: auth_header(users(:natalia))

        assert_response :bad_request
      end

      private

      def auth_header(user)
        { "Authorization" => "Bearer #{AuthToken.encode(user)}" }
      end
    end
  end
end
