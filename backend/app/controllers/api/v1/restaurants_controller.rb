module Api
  module V1
    class RestaurantsController < ApplicationController
      before_action :authenticate!, except: [ :index, :show ]
      before_action :set_restaurant, only: [ :update, :destroy ]

      VENTAS_POR_PAGINA = 20
      MAX_VENTAS_POR_PAGINA = 100

      def index
        restaurants = Restaurant.all
        restaurants = restaurants.where(campus: params[:campus]) if params[:campus].present?
        restaurants = restaurants.where(category: params[:category]) if params[:category].present?

        render json: restaurants.order(:name).map { |r| restaurant_json(r) }
      end

      def mine
        restaurants = current_user.restaurants.order(:name)
        render json: restaurants.map { |r| restaurant_json(r) }
      end

      # Ventas del locatario: los consumos que los estudiantes registraron en
      # los platos de sus locales. Se cruza Expense -> MenuItem -> Restaurant
      # y se filtra por los locales del usuario autenticado. Se pagina con
      # page y per_page (20 por defecto, 100 como máximo).
      def ventas
        consumos = Expense.joins(menu_item: :restaurant)
                          .where(restaurants: { user_id: current_user.id })

        pagina = [ params[:page].to_i, 1 ].max
        por_pagina = VENTAS_POR_PAGINA
        por_pagina = params[:per_page].to_i.clamp(1, MAX_VENTAS_POR_PAGINA) if params[:per_page].present?
        total_ventas = consumos.count

        # includes precarga los platos y locales de todas las ventas en la misma
        # consulta, en vez de buscarlos uno por uno por cada venta (N+1).
        pagina_actual = consumos.includes(menu_item: :restaurant)
                                .order(spent_on: :desc, created_at: :desc, id: :desc)
                                .offset((pagina - 1) * por_pagina)
                                .limit(por_pagina)

        render json: {
          ventas: pagina_actual.map { |c| venta_json(c) },
          total: consumos.sum(:amount),
          paginacion: {
            pagina: pagina,
            por_pagina: por_pagina,
            total_ventas: total_ventas,
            total_paginas: (total_ventas.to_f / por_pagina).ceil
          }
        }
      end

      def show
        restaurant = Restaurant.find(params[:id])
        render json: restaurant_json(restaurant, incluir_menu: true)
      end

      def create
        authorize Restaurant

        restaurant = current_user.restaurants.build(restaurant_params)

        if restaurant.save
          render json: restaurant_json(restaurant), status: :created
        else
          render json: { errors: restaurant.errors.full_messages },
                 status: :unprocessable_entity
        end
      end

      def update
        authorize @restaurant

        if @restaurant.update(restaurant_params)
          render json: restaurant_json(@restaurant)
        else
          render json: { errors: @restaurant.errors.full_messages },
                 status: :unprocessable_entity
        end
      end

      def destroy
        authorize @restaurant

        @restaurant.destroy
        head :no_content
      end

      private

      def set_restaurant
        @restaurant = Restaurant.find(params[:id])
      end

      def restaurant_params
        params.require(:restaurant).permit(:name, :address, :campus,
                                           :category, :description)
      end

      def restaurant_json(restaurant, incluir_menu: false)
        datos = restaurant.slice(:id, :name, :address, :campus, :category, :description)
        datos[:user_id] = restaurant.user_id
        datos[:menu_items] = restaurant.menu_items.map { |i| menu_item_json(i) } if incluir_menu
        datos
      end

      def menu_item_json(item)
        item.slice(:id, :name, :description, :price, :category, :available)
      end

      def venta_json(consumo)
        {
          id: consumo.id,
          amount: consumo.amount,
          spent_on: consumo.spent_on,
          plato: consumo.menu_item&.name,
          local: consumo.menu_item&.restaurant&.name
        }
      end
    end
  end
end
