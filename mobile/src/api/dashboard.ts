import {apiFetch} from './client';

export type Dashboard = {
  mes: string;
  monto_mensual: number | null;
  resumen: {
    total_gastado: number;
    saldo_actual: number | null;
    dias_restantes_mes: number;
    presupuesto_diario: number | null;
  };
  cantidad_gastos: number;
  gasto_promedio: number | null;
  por_dia: {dia: string; total: number}[];
  por_categoria: {categoria: string; total: number}[];
  top_locales: {local: string; total: number}[];
  proyeccion: {gasto_estimado_fin_de_mes: number; supera_monto_mensual: boolean};
};

// GET /dashboard (requiere token) -> métricas del gasto del mes.
export function getDashboard(token: string) {
  return apiFetch<Dashboard>('/dashboard', {token});
}
