Rails.application.routes.draw do
  # Health check por defecto de Rails (200 si la app bootea sin excepciones).
  get "up" => "rails/health#show", as: :rails_health_check

  # Health check propio, usado por el pipeline de Jenkins.
  get "health" => "health#show", as: :health

  namespace :api do
    namespace :v1 do
      post "auth/signup", to: "users#create"  ## registrarse
      post "auth/login", to: "sessions#create" ## iniciar seción
      delete "auth/logout", to: "sessions#destroy" ## cerrar sesión
      get "auth/me", to: "sessions#me"     ## muestra nombre y saldo
      get "dashboard", to: "dashboard#show" ## métricas del gasto del mes
      ## Locales: Ver, editar, crear y borrar lócales
      resources :restaurants do
        get :mine, on: :collection
        get :ventas, on: :collection
        resources :menu_items, only: [ :index, :create ]
      end
      ## Platos: Ver, editar, crear y borrar un plato
      resources :menu_items, only: [ :show, :update, :destroy ]
      ## Gastos: ver, crear, editar y borrar; historial con el registro de auditoría
      resources :expenses do
        get :historial, on: :member
      end

      ## Administración: solo accesible para usuarios con rol admin
      namespace :admin do
        resources :users, only: [ :index ]
      end
    end
  end
end
