import React, {useCallback, useState} from 'react';
import {ActivityIndicator, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {getDashboard, Dashboard} from '../api/dashboard';
import {useAuth} from '../context/AuthContext';
import {formatoCLP} from '../utils/format';
import type {ApiError} from '../api/client';

type Fila = {etiqueta: string; total: number};

// Lista de barras horizontales: el ancho es proporcional al mayor valor.
function Barras({filas, vacio}: {filas: Fila[]; vacio: string}) {
  if (filas.length === 0) {
    return <Text style={styles.vacio}>{vacio}</Text>;
  }
  const maximo = Math.max(...filas.map(f => f.total));
  return (
    <>
      {filas.map(f => (
        <View key={f.etiqueta} style={styles.fila}>
          <View style={styles.filaTexto}>
            <Text style={styles.filaEtiqueta}>{f.etiqueta}</Text>
            <Text style={styles.filaMonto}>{formatoCLP(f.total)}</Text>
          </View>
          <View style={styles.barraFondo}>
            <View style={[styles.barra, {width: `${Math.max((f.total / maximo) * 100, 2)}%`}]} />
          </View>
        </View>
      ))}
    </>
  );
}

// Dashboard del estudiante: mismas métricas que la web, desde GET /dashboard.
export default function DashboardScreen() {
  const {token} = useAuth();
  const [datos, setDatos] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    if (!token) {
      return;
    }
    setError(null);
    try {
      setDatos(await getDashboard(token));
    } catch (e) {
      setError((e as ApiError).message);
    }
  }, [token]);

  // Recarga al tomar foco para reflejar gastos nuevos.
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  if (error) {
    return (
      <View style={styles.centro}>
        <Text style={styles.error}>{error}</Text>
      </View>
    );
  }

  if (!datos) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color="#1d9e75" />
      </View>
    );
  }

  const {resumen, proyeccion} = datos;

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <Text style={styles.titulo}>Mes {datos.mes}</Text>

      {proyeccion.supera_monto_mensual ? (
        <Text style={styles.alerta}>
          A este ritmo gastarás {formatoCLP(proyeccion.gasto_estimado_fin_de_mes)} este mes y
          superarás tu monto mensual de {formatoCLP(datos.monto_mensual)}.
        </Text>
      ) : null}

      <View style={styles.grilla}>
        <View style={styles.dato}>
          <Text style={styles.etiqueta}>Saldo disponible</Text>
          <Text style={styles.valor}>{formatoCLP(resumen.saldo_actual)}</Text>
        </View>
        <View style={styles.dato}>
          <Text style={styles.etiqueta}>Total gastado</Text>
          <Text style={styles.valor}>{formatoCLP(resumen.total_gastado)}</Text>
        </View>
        <View style={styles.dato}>
          <Text style={styles.etiqueta}>Por día</Text>
          <Text style={styles.valor}>{formatoCLP(resumen.presupuesto_diario)}</Text>
        </View>
        <View style={styles.dato}>
          <Text style={styles.etiqueta}>Proyección</Text>
          <Text style={styles.valor}>{formatoCLP(proyeccion.gasto_estimado_fin_de_mes)}</Text>
        </View>
      </View>

      <View style={styles.tarjeta}>
        <Text style={styles.subtitulo}>Gasto por categoría</Text>
        <Barras
          filas={datos.por_categoria.map(c => ({etiqueta: c.categoria, total: c.total}))}
          vacio="Sin gastos este mes."
        />
      </View>

      <View style={styles.tarjeta}>
        <Text style={styles.subtitulo}>Locales donde más gastas</Text>
        <Barras
          filas={datos.top_locales.map(l => ({etiqueta: l.local, total: l.total}))}
          vacio="Sin consumos en locales."
        />
      </View>

      <View style={styles.tarjeta}>
        <Text style={styles.subtitulo}>Gasto por día</Text>
        <Barras
          filas={datos.por_dia.map(d => ({etiqueta: d.dia, total: d.total}))}
          vacio="Sin gastos este mes."
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centro: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24},
  contenido: {padding: 16, backgroundColor: '#f3f4f6'},
  titulo: {fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 12},
  alerta: {
    backgroundColor: '#fee2e2',
    color: '#b91c1c',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  grilla: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between'},
  dato: {backgroundColor: '#fff', borderRadius: 12, padding: 14, width: '48%', marginBottom: 12},
  etiqueta: {fontSize: 13, color: '#6b7280'},
  valor: {fontSize: 20, fontWeight: '700', color: '#1d9e75', marginTop: 4},
  tarjeta: {backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12},
  subtitulo: {fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 10},
  fila: {marginBottom: 10},
  filaTexto: {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4},
  filaEtiqueta: {fontSize: 14, color: '#111827'},
  filaMonto: {fontSize: 14, fontWeight: '600', color: '#1d9e75'},
  barraFondo: {backgroundColor: '#e7f6f0', borderRadius: 6, height: 10},
  barra: {backgroundColor: '#1d9e75', borderRadius: 6, height: 10},
  vacio: {color: '#6b7280'},
  error: {color: '#b91c1c', textAlign: 'center'},
});
