module Api
  module V1
    # Dashboard del estudiante: métricas de su gasto del mes.
    # GET /api/v1/dashboard?month=AAAA-MM (por defecto, el mes actual).
    class DashboardController < ApplicationController
      before_action :authenticate!

      def show
        fecha = Date.current
        fecha = Date.strptime(params[:month].to_s, "%Y-%m") if params[:month].present?

        render json: MetricasGasto.new(current_user, fecha).call
      rescue Date::Error
        render json: { error: "Parámetro month inválido. Usa el formato AAAA-MM" },
               status: :bad_request
      end
    end
  end
end
