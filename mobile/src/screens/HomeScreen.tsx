import React from 'react';
import {ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useAuth} from '../context/AuthContext';
import {formatoCLP} from '../utils/format';
import type {RootStackParamList} from '../navigation/AppNavigator';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Home'>;
type Destino = 'Locales' | 'MisGastos' | 'Dashboard' | 'MiLocal' | 'MisVentas' | 'Usuarios';
type Accion = {icono: string; titulo: string; detalle: string; destino: Destino};

const ROLES: Record<string, string> = {
  estudiante: 'Estudiante',
  locatario: 'Locatario',
  admin: 'Administrador',
};

// Acciones del menú según el rol: el locatario gestiona su local; el
// estudiante (y el admin) consulta locales, gastos y su dashboard.
function accionesPara(rol?: string): Accion[] {
  if (rol === 'locatario') {
    return [
      {icono: '🍽️', titulo: 'Mi local', detalle: 'Carta y platos', destino: 'MiLocal'},
      {icono: '💰', titulo: 'Mis ventas', detalle: 'Consumos registrados', destino: 'MisVentas'},
    ];
  }
  const acciones: Accion[] = [
    {icono: '🏪', titulo: 'Locales', detalle: 'Cartas y precios', destino: 'Locales'},
    {icono: '🧾', titulo: 'Mis gastos', detalle: 'Registro del mes', destino: 'MisGastos'},
    {icono: '📊', titulo: 'Dashboard', detalle: 'Métricas y proyección', destino: 'Dashboard'},
  ];
  if (rol === 'admin') {
    acciones.push({icono: '👥', titulo: 'Usuarios', detalle: 'Administración', destino: 'Usuarios'});
  }
  return acciones;
}

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const {user, cerrarSesion} = useAuth();
  const esLocatario = user?.role === 'locatario';
  const nombre = user?.name?.split(' ')[0] ?? '';

  const saldo = user?.current_balance ?? 0;
  const monto = user?.monthly_balance ?? 0;
  const porcentaje = monto > 0 ? Math.min(Math.max(saldo / monto, 0), 1) : 0;
  const colorBarra = porcentaje < 0.2 ? '#ef4444' : porcentaje < 0.5 ? '#f59e0b' : '#a7f3d0';

  return (
    <ScrollView style={styles.fondo} contentContainerStyle={styles.contenido}>
      <View style={styles.cabecera}>
        <Text style={styles.saludo}>Hola, {nombre} 👋</Text>
        <Text style={styles.rol}>{ROLES[user?.role ?? ''] ?? user?.role}</Text>

        {esLocatario ? (
          <Text style={styles.mensaje}>Gestiona tu carta y revisa tus ventas.</Text>
        ) : (
          <View style={styles.saldoCaja}>
            <Text style={styles.saldoEtiqueta}>Saldo disponible del mes</Text>
            <Text style={styles.saldo}>{formatoCLP(user?.current_balance)}</Text>
            {monto > 0 ? (
              <>
                <View style={styles.barraFondo}>
                  <View
                    style={[styles.barra, {width: `${porcentaje * 100}%`, backgroundColor: colorBarra}]}
                  />
                </View>
                <Text style={styles.saldoDetalle}>
                  Te queda el {Math.round(porcentaje * 100)}% de {formatoCLP(monto)}
                </Text>
              </>
            ) : null}
          </View>
        )}
      </View>

      <Text style={styles.seccion}>¿Qué quieres hacer?</Text>
      <View style={styles.grilla}>
        {accionesPara(user?.role).map(a => (
          <TouchableOpacity
            key={a.destino}
            style={styles.tile}
            onPress={() => navigation.navigate(a.destino)}>
            <Text style={styles.icono}>{a.icono}</Text>
            <Text style={styles.tileTitulo}>{a.titulo}</Text>
            <Text style={styles.tileDetalle}>{a.detalle}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.salir} onPress={cerrarSesion}>
        <Text style={styles.salirTexto}>Cerrar sesión</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fondo: {flex: 1, backgroundColor: '#f3f4f6'},
  contenido: {paddingBottom: 32},
  cabecera: {
    backgroundColor: '#1d9e75',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 28,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  saludo: {fontSize: 26, fontWeight: '800', color: '#fff'},
  rol: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    color: '#fff',
    fontWeight: '600',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  mensaje: {color: '#e7f6f0', fontSize: 15, marginTop: 16},
  saldoCaja: {
    marginTop: 20,
    backgroundColor: '#0f6e56',
    borderRadius: 18,
    padding: 18,
  },
  saldoEtiqueta: {color: '#c7eadc', fontSize: 13},
  saldo: {color: '#fff', fontSize: 38, fontWeight: '800', marginTop: 4},
  barraFondo: {backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 999, height: 8, marginTop: 14},
  barra: {borderRadius: 999, height: 8},
  saldoDetalle: {color: '#c7eadc', fontSize: 12, marginTop: 6},
  seccion: {fontSize: 16, fontWeight: '700', color: '#111827', marginTop: 24, marginHorizontal: 20},
  grilla: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 12,
  },
  tile: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: {width: 0, height: 2},
    elevation: 2,
  },
  icono: {fontSize: 30},
  tileTitulo: {fontSize: 16, fontWeight: '700', color: '#111827', marginTop: 10},
  tileDetalle: {fontSize: 12, color: '#6b7280', marginTop: 2},
  salir: {marginTop: 12, marginHorizontal: 20, paddingVertical: 14, alignItems: 'center'},
  salirTexto: {color: '#ef4444', fontSize: 15, fontWeight: '600'},
});
