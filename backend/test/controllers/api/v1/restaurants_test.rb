require "test_helper"

module Api
  module V1
    class RestaurantsTest < ActionDispatch::IntegrationTest
      test "index es publico y lista los locales" do
        get "/api/v1/restaurants"

        assert_response :success
        assert_equal 1, response.parsed_body.size
      end

      test "index filtra por campus" do
        get "/api/v1/restaurants", params: { campus: "Inexistente" }

        assert_response :success
        assert_empty response.parsed_body
      end

      test "show incluye el menu del local" do
        get "/api/v1/restaurants/#{restaurants(:casino_central).id}"

        assert_response :success
        assert_equal 2, response.parsed_body["menu_items"].size
      end

      test "show responde 404 si el local no existe" do
        get "/api/v1/restaurants/999999"
        assert_response :not_found
      end

      test "create requiere autenticacion" do
        assert_no_difference "Restaurant.count" do
          post "/api/v1/restaurants", params: {
            restaurant: { name: "Pirata", address: "x", campus: "y" }
          }, as: :json
        end

        assert_response :unauthorized
      end

      test "create guarda el local del locatario autenticado" do
        assert_difference "Restaurant.count", 1 do
          post "/api/v1/restaurants",
               params: { restaurant: { name: "Nuevo", address: "Calle 1", campus: "Central" } },
               headers: auth_header(users(:comerciante)), as: :json
        end

        assert_response :created
        assert_equal users(:comerciante).id, Restaurant.last.user_id
      end

      test "un estudiante no puede crear locales" do
        assert_no_difference "Restaurant.count" do
          post "/api/v1/restaurants",
               params: { restaurant: { name: "Nuevo", address: "Calle 1", campus: "Central" } },
               headers: auth_header(users(:natalia)), as: :json
        end

        assert_response :forbidden
      end

      test "un admin puede crear locales" do
        post "/api/v1/restaurants",
             params: { restaurant: { name: "Local admin", address: "Calle 2", campus: "Central" } },
             headers: auth_header(users(:admin)), as: :json

        assert_response :created
      end

      test "create rechaza datos invalidos" do
        post "/api/v1/restaurants",
             params: { restaurant: { name: "" } },
             headers: auth_header(users(:comerciante)), as: :json

        assert_response :unprocessable_entity
        assert response.parsed_body["errors"].present?
      end

      test "update modifica un local propio" do
        local = restaurants(:casino_central)

        patch "/api/v1/restaurants/#{local.id}",
              params: { restaurant: { description: "Actualizado" } },
              headers: auth_header(users(:comerciante)), as: :json

        assert_response :success
        assert_equal "Actualizado", local.reload.description
      end

      test "update no permite modificar un local ajeno" do
        local = restaurants(:casino_central)
        original = local.description

        patch "/api/v1/restaurants/#{local.id}",
              params: { restaurant: { description: "Hackeado" } },
              headers: auth_header(users(:natalia)), as: :json

        assert_response :forbidden
        assert_equal original, local.reload.description
      end

      test "destroy elimina un local propio" do
        assert_difference "Restaurant.count", -1 do
          delete "/api/v1/restaurants/#{restaurants(:casino_central).id}",
                 headers: auth_header(users(:comerciante))
        end

        assert_response :no_content
      end

      test "destroy no permite eliminar un local ajeno" do
        assert_no_difference "Restaurant.count" do
          delete "/api/v1/restaurants/#{restaurants(:casino_central).id}",
                 headers: auth_header(users(:natalia))
        end

        assert_response :forbidden
      end

      test "un admin puede eliminar un local ajeno" do
        assert_difference "Restaurant.count", -1 do
          delete "/api/v1/restaurants/#{restaurants(:casino_central).id}",
                 headers: auth_header(users(:admin))
        end

        assert_response :no_content
      end

      test "mine requiere autenticacion" do
        get "/api/v1/restaurants/mine"

        assert_response :unauthorized
      end

      test "mine devuelve solo los locales del usuario autenticado" do
        natalia = users(:natalia)
        propio = natalia.restaurants.create!(name: "Café Natalia", address: "Macul 123",
                                             campus: "Campus Macul")

        get "/api/v1/restaurants/mine", headers: auth_header(natalia)

        assert_response :success
        assert_equal [ propio.id ], response.parsed_body.map { |r| r["id"] }
      end

      test "ventas requiere autenticacion" do
        get "/api/v1/restaurants/ventas"

        assert_response :unauthorized
      end

      test "ventas devuelve los consumos de los locales del locatario" do
        get "/api/v1/restaurants/ventas", headers: auth_header(users(:comerciante))

        assert_response :success
        assert_equal 3500, response.parsed_body["total"]
        assert_equal 1, response.parsed_body["ventas"].size
        assert_equal "Menú del día", response.parsed_body["ventas"].first["plato"]
      end

      test "ventas no incluye consumos de locales ajenos" do
        get "/api/v1/restaurants/ventas", headers: auth_header(users(:natalia))

        assert_response :success
        assert_equal 0, response.parsed_body["total"]
        assert_empty response.parsed_body["ventas"]
      end

      test "ventas usa un número fijo de consultas sin importar cuántas ventas haya" do
        get "/api/v1/restaurants/ventas", headers: auth_header(users(:comerciante))

        con_una_venta = contar_consultas do
          get "/api/v1/restaurants/ventas", headers: auth_header(users(:comerciante))
        end

        agregar_ventas(5)

        con_seis_ventas = contar_consultas do
          get "/api/v1/restaurants/ventas", headers: auth_header(users(:comerciante))
        end

        assert_equal con_una_venta, con_seis_ventas,
                     "Las consultas crecen con el número de ventas (N+1)"
      end

      test "ventas se pagina con page y per_page" do
        agregar_ventas(5)

        get "/api/v1/restaurants/ventas", params: { page: 2, per_page: 4 },
                                          headers: auth_header(users(:comerciante))

        assert_response :success
        assert_equal 2, response.parsed_body["ventas"].size
        assert_equal 3500 + (5 * 2200), response.parsed_body["total"]
        assert_equal({ "pagina" => 2, "por_pagina" => 4, "total_ventas" => 6, "total_paginas" => 2 },
                     response.parsed_body["paginacion"])
      end

      test "ventas muestra 20 por página por defecto y como máximo 100" do
        agregar_ventas(25)

        get "/api/v1/restaurants/ventas", headers: auth_header(users(:comerciante))
        assert_equal 20, response.parsed_body["ventas"].size

        get "/api/v1/restaurants/ventas", params: { per_page: 500 },
                                          headers: auth_header(users(:comerciante))
        assert_equal 100, response.parsed_body["paginacion"]["por_pagina"]
      end

      private

      def auth_header(user)
        { "Authorization" => "Bearer #{AuthToken.encode(user)}" }
      end

      # Cuenta las consultas que hace el código, incluidas las que responde la
      # caché de consultas (sin esquema ni transacciones).
      def contar_consultas(&bloque)
        consultas = 0
        contador = lambda do |*, payload|
          next if payload[:name] == "SCHEMA"
          next if payload[:sql].match?(/\A\s*(BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE)/i)

          consultas += 1
        end
        ActiveSupport::Notifications.subscribed(contador, "sql.active_record", &bloque)
        consultas
      end

      def agregar_ventas(cantidad)
        filas = Array.new(cantidad) do
          { user_id: users(:natalia).id, menu_item_id: menu_items(:completo).id,
            amount: 2200, spent_on: Date.current }
        end
        Expense.insert_all(filas)
      end
    end
  end
end
