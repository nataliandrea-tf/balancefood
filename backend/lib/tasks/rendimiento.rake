namespace :rendimiento do
  desc "Genera consumos de prueba en los locales del locatario demo para medir GET /restaurants/ventas"
  task datos: :environment do
    abort "Esta tarea es solo para desarrollo" if Rails.env.production?

    locatario = User.find_by!(email: "locatario@balancefood.cl")
    platos = MenuItem.joins(:restaurant).where(restaurants: { user_id: locatario.id }).to_a
    abort "El locatario no tiene platos. Ejecuta primero bin/rails db:seed" if platos.empty?

    if Expense.exists?(description: "Consumo de carga")
      puts "Los datos de volumen ya existen; no se crean de nuevo."
      next
    end

    estudiantes = (1..50).map do |i|
      User.find_or_create_by!(email: "carga#{i}@balancefood.cl") do |usuario|
        usuario.name = "Estudiante de carga #{i}"
        usuario.password = "balancefood2026"
      end
    end

    # insert_all inserta todo en una sola consulta (sin validaciones ni
    # auditoría), suficiente para tener volumen en desarrollo.
    consumos = estudiantes.flat_map do |estudiante|
      Array.new(20) do |n|
        plato = platos[(estudiante.id + n) % platos.size]
        {
          user_id: estudiante.id,
          menu_item_id: plato.id,
          amount: plato.price,
          description: "Consumo de carga",
          spent_on: Date.current - (n % 28)
        }
      end
    end
    Expense.insert_all(consumos)

    total = Expense.joins(menu_item: :restaurant).where(restaurants: { user_id: locatario.id }).count
    puts "#{consumos.size} consumos creados. El locatario tiene #{total} ventas."
  end
end
