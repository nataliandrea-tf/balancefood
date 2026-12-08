module Api
  module V1
    class ExpensesController < ApplicationController
      before_action :authenticate!
      before_action :set_expense, only: [ :show, :update, :destroy, :historial ]

      def index
        gastos = current_user.expenses
        mes = nil

        if params[:month].present?
          mes = parsear_mes(params[:month])
          unless mes
            return render json: { error: "Parámetro month inválido. Usa el formato AAAA-MM" },
                          status: :bad_request
          end
          gastos = gastos.for_month(mes)
        end

        render json: {
          expenses: gastos.order(spent_on: :desc).map { |g| expense_json(g) },
          summary: ResumenMensual.new(current_user, mes || Date.current).call
        }
      end

      def show
        render json: expense_json(@expense)
      end

      def create
        gasto = current_user.expenses.build(expense_params)

        if gasto.save
          render json: expense_json(gasto), status: :created
        else
          render json: { errors: gasto.errors.full_messages },
                 status: :unprocessable_entity
        end
      end

      def update
        if @expense.update(expense_params)
          render json: expense_json(@expense)
        else
          render json: { errors: @expense.errors.full_messages },
                 status: :unprocessable_entity
        end
      end

      def destroy
        @expense.destroy
        head :no_content
      end

      # Historial de auditoría del gasto: cada creación/edición/borrado, con
      # quién lo hizo y qué cambió (gracias a la gema audited).
      def historial
        render json: @expense.audits.order(:version).map { |a| audit_json(a) }
      end

      private

      def set_expense
        @expense = current_user.expenses.find(params[:id])
      end

      def expense_params
        params.require(:expense).permit(:amount, :description, :spent_on, :menu_item_id)
      end

      def parsear_mes(valor)
        return nil unless valor.is_a?(String)

        Date.strptime(valor, "%Y-%m")
      rescue Date::Error
        nil
      end

      def expense_json(gasto)
        gasto.slice(:id, :amount, :description, :spent_on, :menu_item_id)
      end

      def audit_json(audit)
        {
          version: audit.version,
          action: audit.action,
          changes: audit.audited_changes,
          user: audit.user&.name,
          created_at: audit.created_at
        }
      end
    end
  end
end
