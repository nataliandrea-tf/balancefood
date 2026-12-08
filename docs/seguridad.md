# Checklist de seguridad

Revisión básica de seguridad del proyecto (Tarea 3, sección 6). Cada punto indica la evidencia y dónde verificarla.

| # | Punto | Estado | Evidencia |
|---|---|:---:|---|
| 1 | Sin secretos en el repositorio ni en el historial | ✅ | `.gitignore` excluye `.env*`, `config/master.key` y `config/credentials/*.key`. Búsqueda en todo el historial sin coincidencias de claves (ver abajo) |
| 2 | `.env` fuera de Git y `.env.example` documentado | ✅ | `backend/.env.example`, `frontend/.env.example`, `mobile/.env.example` |
| 3 | Configuración por variables de entorno o credentials | ✅ | `DATABASE_URL`, `BALANCEFOOD_BACKEND_DATABASE_PASSWORD`, `CORS_ORIGINS`, `RAILS_MASTER_KEY` (backend); `VITE_API_URL` (web); `API_URL` (móvil). Secretos de Rails en `config/credentials.yml.enc` (cifrado) |
| 4 | Validación de los datos del usuario | ✅ | Strong parameters en todos los controladores (`params.require(...).permit(...)`); validaciones de modelo (presencia, formato de email, montos enteros > 0, saldo suficiente) y restricciones `NOT NULL` y `CHECK` en PostgreSQL |
| 5 | Autenticación en API, web y móvil | ✅ | Contraseñas con bcrypt (`has_secure_password`); token firmado (`AuthToken`, `MessageVerifier`) con expiración de 24 h; web: token adjunto por `api/client.js` y cierre de sesión ante 401; móvil: token guardado en Keychain/Keystore (`react-native-keychain`) |
| 6 | Autorización por rol o propietario | ✅ | Pundit: `RestaurantPolicy` (dueño o admin), `UserPolicy` (solo admin) → 403. Los gastos se buscan siempre dentro de `current_user.expenses` → un recurso ajeno responde 404 |
| 7 | Endpoints sensibles protegidos | ✅ | `before_action :authenticate!` en gastos, dashboard, ventas, administración y escrituras. Sin token solo responden el registro y el login, y el catálogo público de solo lectura (`GET /restaurants`, `GET /restaurants/:id`, `GET /restaurants/:id/menu_items`, `GET /menu_items/:id`). Cubierto por tests que esperan 401 |
| 8 | HTTPS en producción | ✅ | `config.force_ssl = true` y `config.assume_ssl = true` en `production.rb`; web y API publicadas en `https://balancefood.frubilarz.cl` y `https://apibalancefood.frubilarz.cl` (certificado Let's Encrypt en el proxy Nginx) |

## Controles automáticos en CI

El pipeline de GitHub Actions (`.github/workflows/ci.yml`) revisa la seguridad en cada push y Pull Request:

- **Brakeman**: análisis estático de vulnerabilidades en el código Rails.
- **bundler-audit**: gemas con vulnerabilidades conocidas.
- **npm audit** (web y móvil): dependencias de producción con severidad alta o crítica.

En su primera ejecución (PR #66), el pipeline detectó y se corrigieron: `image_processing` (2 críticas, se eliminó la gema sin uso), `rack` y `websocket-driver` (críticas y altas), `react-router` (alta) y `cross-spawn` (crítica). Las alertas de Dependabot quedan activadas en el repositorio.

## Búsqueda de secretos en el historial

```bash
git log --all --oneline -G "(sk-ant|AKIA|ghp_|BEGIN RSA|BEGIN OPENSSH)"
```

Sin resultados. La única coincidencia de `password = "..."` en el historial es la contraseña de los usuarios de demostración (`balancefood2026`), que es pública a propósito: está documentada en el README para la defensa y solo existe en datos de prueba.

## Pruebas que respaldan el checklist

- `test/controllers/api/v1/*_test.rb`: casos 401 sin token, 403 sin permiso y 404 en recursos ajenos.
- `test/models/restricciones_bd_test.rb`: PostgreSQL rechaza datos inválidos aunque se omitan las validaciones del modelo.
- `test/controllers/api/v1/dashboard_test.rb`: el dashboard exige token y no muestra gastos de otros usuarios.
