import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, FlatList, ActivityIndicator, Image, ScrollView, Dimensions, TouchableOpacity } from 'react-native';
import { SafeAreaView } from '@components/containers';
import { Button } from '@components/common/Button';
import { fetchPOSRegisters, fetchPOSSessions, createPOSSesionOdoo, closePOSSesionOdoo } from '@api/services/generalApi';
import { AntDesign } from '@expo/vector-icons';

const { height: screenHeight } = Dimensions.get('window');

const POSRegister = ({ navigation }) => {
  const [registers, setRegisters] = useState([]);
  const [openSessions, setOpenSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadRegistersAndSessions = async () => {
      setLoading(true);
      setError(null);
      try {
        const [regs, sessions] = await Promise.all([
          fetchPOSRegisters({ limit: 20 }),
          fetchPOSSessions({ state: 'opened' })
        ]);
        // Filter registers to only show those with 'restaurant' in the name (case-insensitive)
        const restaurantRegs = Array.isArray(regs) ? regs.filter(r => r.name && r.name.toLowerCase().includes('restaurant')) : [];
        setRegisters(restaurantRegs);
        // Filter open sessions to only show those with 'restaurant' in the config name (case-insensitive)
        const restaurantSessions = Array.isArray(sessions) ? sessions.filter(s => s.config_id && s.config_id[1] && s.config_id[1].toLowerCase().includes('restaurant')) : [];
        setOpenSessions(restaurantSessions);
      } catch (err) {
        setError('Failed to load POS registers or sessions');
      } finally {
        setLoading(false);
      }
    };
    loadRegistersAndSessions();
  }, []);

  const handleOpenRegisterSession = async (register) => {
    setLoading(true);
    try {
      // You may want to pass userId if needed
      const resp = await createPOSSesionOdoo({ configId: register.id });
      if (resp && resp.error) {
        Alert.alert('Error', resp.error.message || 'Failed to open register');
      } else {
        Alert.alert('Register Opened', `Session ID: ${resp.result}`);
        // Reload sessions to reflect new open session
        const sessions = await fetchPOSSessions({ state: 'opened' });
        setOpenSessions(sessions);
      }
    } catch (err) {
      Alert.alert('Error', err?.message || 'Failed to open register');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseRegisterSession = async (sessionId) => {
    Alert.alert(
      'Close Register',
      'Are you sure you want to close this register?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Close',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const resp = await closePOSSesionOdoo({ sessionId });
              if (resp && resp.error) {
                Alert.alert('Error', resp.error.message || 'Failed to close register');
              } else {
                Alert.alert('Register Closed', 'Session closed successfully');
                // Reload sessions to reflect closed session
                const sessions = await fetchPOSSessions({ state: 'opened' });
                setOpenSessions(sessions);
              }
            } catch (err) {
              Alert.alert('Error', err?.message || 'Failed to close register');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleContinueSelling = (session) => {
    navigation.navigate('ChooseOrderType', {
      sessionId: session.id,
      registerName: session.name,
      userId: session.user_id?.[0],
      userName: session.user_id?.[1],
      openingAmount: session.cash_register_balance_start || 0,
    });
  };

  const renderOpenSession = ({ item }) => {
    console.log('Open session item:', item);
    return (
      <View style={[styles.card, styles.sessionItemCard]}>
        <View style={styles.cardHeader}>
          <Image source={require('@assets/images/logo/logo.png')} style={styles.cardIcon} />
          <View style={{ flex: 1 }}>
            <Text style={styles.sessionTitle}>{item.config_id?.[1] || item.config_id?.[0] || 'Restaurant'}</Text>
            <Text style={styles.sessionMeta}>Session #{item.id} • {item.state}</Text>
            <Text style={styles.cardSubtitle}>Tap Continue to resume selling for this session</Text>
          </View>
          <Text style={styles.badge}>Restaurant</Text>
        </View>

        <View style={styles.userRow}>
          <Text style={styles.userIcon}>👤</Text>
          <Text style={[styles.sessionUser, styles.userText]}>User: {item.user_id?.[1] || '—'}</Text>
        </View>
        <View style={styles.dateRow}>
          <Text style={styles.clockIcon}>🕒</Text>
          <Text style={[styles.sessionDate, styles.dateText]}>Opened At: {item.start_at ? new Date(item.start_at).toLocaleString() : '—'}</Text>
        </View>
        <View style={styles.cashRow}>
          <Text style={styles.cashIcon}>💵</Text>
          <Text style={[styles.sessionAmount, styles.cashText]}>Opening Amount: {typeof item.cash_register_balance_start === 'number' ? item.cash_register_balance_start.toFixed(2) : '—'}</Text>
        </View>

        <View style={styles.divider} />
        <View style={styles.cardActions}>
          <View style={styles.actionCol}>
            <Button title="Continue" onPress={() => handleContinueSelling(item)} style={styles.primaryBtn} textStyle={styles.primaryBtnText} />
          </View>
          <View style={styles.actionCol}>
            <Button title="Close" onPress={() => handleCloseRegisterSession(item.id)} style={styles.dangerBtn} textStyle={styles.dangerBtnText} />
          </View>
        </View>
      </View>
    );
  };

  const renderRegister = ({ item }) => (
    <View style={[styles.card, styles.registerCard]}>
      <View style={styles.cardHeader}>
        <Image source={require('@assets/images/logo/logo.png')} style={styles.cardIcon} />
        <View style={{ flex: 1 }}>
          <Text style={styles.sessionTitle}>{item.name}</Text>
          <Text style={styles.sessionMeta}>ID {item.id}</Text>
          <Text style={styles.cardSubtitle}>Open this register to start a new session</Text>
        </View>
        <Text style={styles.badge}>Restaurant</Text>
      </View>

      <View style={{ marginTop: 12 }}>
        <Button
          title="Open Register"
          onPress={() => handleOpenRegisterSession(item)}
          style={[styles.primaryBtn, { width: '100%' }]}
          textStyle={styles.primaryBtnText}
        />
      </View>
    </View>
  );

  // Filter out registers that already have open sessions (type-safe)
  const openConfigIds = openSessions.map(s => Number(s.config_id?.[0]));
  const availableRegisters = registers.filter(r => !openConfigIds.includes(Number(r.id)));

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.simpleHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AntDesign name="left" size={18} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>POS Register</Text>
      </View>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionTitle}>Open Registers</Text>
        {loading ? (
          <ActivityIndicator size="large" color="#2b6cb0" style={{ marginVertical: 16 }} />
        ) : error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : openSessions.length === 0 ? (
          <Text style={styles.emptyText}>No open registers for Restaurant.</Text>
        ) : (
          openSessions.map(item => (
            <View key={item.id.toString()}>
              {renderOpenSession({ item })}
            </View>
          ))
        )}

        <Text style={styles.sectionTitle}>Available Registers</Text>
        {availableRegisters.length === 0 ? (
          <Text style={styles.emptyText}>No available restaurant registers.</Text>
        ) : (
          availableRegisters.map(item => (
            <View key={item.id.toString()}>
              {renderRegister({ item })}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const isSmallScreen = screenHeight < 900;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  simpleHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#2b6cb0', paddingVertical: 6, paddingHorizontal: 10 },
  backBtn: { padding: 4, marginRight: 8 },
  headerTitle: { color: '#fff', fontSize: 14, fontWeight: '700' },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: isSmallScreen ? 8 : 12, paddingTop: isSmallScreen ? 4 : 20, paddingBottom: 16 },
  openBtn: { marginTop: 8, width: '95%', paddingVertical: isSmallScreen ? 8 : 16, borderRadius: 8, minHeight: isSmallScreen ? 38 : 52, justifyContent: 'center' },
  sessionItem: { backgroundColor: '#f6f8fa', padding: isSmallScreen ? 8 : 14, borderRadius: 8, marginBottom: 8, width: '100%' },
  sessionTitle: { fontWeight: '800', fontSize: isSmallScreen ? 14 : 20, color: '#2b6cb0' },
  sessionState: { fontSize: isSmallScreen ? 10 : 14, color: '#444', marginTop: 1 },
  sessionUser: { fontSize: isSmallScreen ? 12 : 16, color: '#444', marginTop: isSmallScreen ? 6 : 22, fontWeight: '700' },
  sessionId: { fontSize: isSmallScreen ? 9 : 12, color: '#888', marginTop: 1 },
  sessionDate: { fontSize: isSmallScreen ? 12 : 16, color: '#666', marginTop: isSmallScreen ? 4 : 12 },
  sessionAmount: { fontSize: isSmallScreen ? 14 : 18, color: '#2b6cb0', marginTop: 2, fontWeight: '800' },
  card: { width: '100%', backgroundColor: '#fff', borderRadius: 8, padding: isSmallScreen ? 8 : 14, marginBottom: 8, elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, borderLeftWidth: 4, borderLeftColor: '#2b6cb0' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', position: 'relative' },
  cardIcon: { width: isSmallScreen ? 36 : 84, height: isSmallScreen ? 36 : 84, marginRight: isSmallScreen ? 8 : 16, borderRadius: 8, resizeMode: 'cover' },
  sessionItemCard: { paddingVertical: isSmallScreen ? 6 : 18 },
  registerCard: { paddingVertical: isSmallScreen ? 6 : 18 },
  sessionMeta: { fontSize: isSmallScreen ? 9 : 12, color: '#666', marginTop: 1 },
  cardSubtitle: { fontSize: isSmallScreen ? 10 : 13, color: '#6b7a90', marginTop: 2 },
  badge: { backgroundColor: '#e6f2ff', color: '#184e86', paddingVertical: isSmallScreen ? 2 : 6, paddingHorizontal: isSmallScreen ? 6 : 12, borderRadius: 8, fontWeight: '900', fontSize: isSmallScreen ? 9 : 14, overflow: 'hidden', position: 'absolute', right: 4, top: 4 },
  divider: { height: 1, backgroundColor: '#eef3fb', marginTop: 6, marginBottom: 4 },
  userRow: { flexDirection: 'row', alignItems: 'center', marginTop: isSmallScreen ? 8 : 32 },
  userIcon: { fontSize: isSmallScreen ? 14 : 20, marginRight: 4 },
  userText: { marginTop: 0 },
  dateRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  clockIcon: { fontSize: isSmallScreen ? 12 : 18, marginRight: 4, color: '#6b7a90' },
  dateText: { marginTop: 0 },
  cashRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  cashIcon: { fontSize: isSmallScreen ? 14 : 20, marginRight: 4, color: '#2b6cb0' },
  cashText: { marginTop: 0 },
  cardActions: { flexDirection: 'row', marginTop: isSmallScreen ? 6 : 16 },
  actionCol: { flex: 1, marginHorizontal: 3 },
  primaryBtn: { backgroundColor: '#2b6cb0', borderRadius: 6, paddingVertical: isSmallScreen ? 8 : 16, minHeight: isSmallScreen ? 36 : 56, justifyContent: 'center', alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: isSmallScreen ? 12 : 18, fontWeight: '800' },
  dangerBtn: { backgroundColor: '#c0392b', borderRadius: 6, paddingVertical: isSmallScreen ? 8 : 16, minHeight: isSmallScreen ? 36 : 56, justifyContent: 'center', alignItems: 'center' },
  dangerBtnText: { color: '#fff', fontSize: isSmallScreen ? 12 : 18, fontWeight: '800' },
  sectionTitle: { fontWeight: '800', fontSize: isSmallScreen ? 14 : 18, marginBottom: 6, color: '#23395d', marginTop: 4, alignSelf: 'flex-start' },
  emptyText: { color: '#888', fontSize: isSmallScreen ? 11 : 14, paddingVertical: 6 },
  errorText: { color: '#c00', fontSize: isSmallScreen ? 11 : 14, paddingVertical: 6 },
});

export default POSRegister;
