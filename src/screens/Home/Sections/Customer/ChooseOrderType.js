import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, Dimensions } from 'react-native';

import { SafeAreaView } from '@components/containers';
import { createDraftPosOrderOdoo, fetchPosPresets } from '@api/services/generalApi';
import { AntDesign } from '@expo/vector-icons';

const { height: screenHeight } = Dimensions.get('window');
const isSmallScreen = screenHeight < 900;

const ChooseOrderType = ({ navigation, route }) => {
  const params = route?.params || {};

  const goDineIn = () => {
    navigation.navigate('TablesScreen', { ...params, order_type: 'DINEIN' });
  };

  const [loading, setLoading] = useState(false);

  const goTakeaway = async () => {
    setLoading(true);
    try {
      // Always create a fresh takeaway draft (do not reuse previous draft)
      const sessionId = params?.sessionId || null;
      const userId = params?.userId || null;
      // choose a preset (prefer takeaway)
      let preset_id = 10;
      let preset = { id: 10, name: 'Takeaway' };
      try {
        const resp = await fetchPosPresets({ limit: 200 });
        if (resp && resp.result && Array.isArray(resp.result) && resp.result.length > 0) {
          const take = resp.result.find(p => String(p.name).toLowerCase().includes('take'));
          const chosen = take || resp.result[0];
          preset_id = chosen.id;
          preset = { id: chosen.id, name: chosen.name };
        }
      } catch (e) {
        // ignore, will use fallback
      }

      const created = await createDraftPosOrderOdoo({ sessionId, userId, tableId: false, preset_id, order_type: 'TAKEAWAY' });
      if (created && created.result) {
        const orderId = created.result;
        navigation.navigate('POSProducts', { ...params, orderId, preset, preset_id, cartOwner: `order_${orderId}`, order_type: 'TAKEAWAY' });
      } else {
        Alert.alert('Error', 'Could not create takeaway order');
      }
    } catch (err) {
      console.error('goTakeaway error', err);
      Alert.alert('Error', err?.message || 'Failed to create takeaway order');
    } finally {
      setLoading(false);
    }
  };

  const openTakeawayOrders = () => {
    navigation.navigate('TakeawayOrders', { ...params });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.simpleHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AntDesign name="left" size={18} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Choose Order Type</Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>Select service type</Text>
        <TouchableOpacity style={[styles.btn, styles.dine]} onPress={goDineIn}>
          <Text style={styles.btnText}>DINE IN</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.take]} onPress={goTakeaway}>
          <Text style={styles.btnText}>NEW TAKEOUT ORDER</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.take]} onPress={openTakeawayOrders}>
          <Text style={styles.btnText}>TAKEOUT ORDERS</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  simpleHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#2b6cb0', paddingVertical: 6, paddingHorizontal: 10 },
  backBtn: { padding: 4, marginRight: 8 },
  headerTitle: { color: '#fff', fontSize: 14, fontWeight: '700' },
  content: { flex: 1, justifyContent: 'flex-start', alignItems: 'center', padding: isSmallScreen ? 12 : 20, paddingTop: isSmallScreen ? 6 : 40 },
  title: { fontSize: isSmallScreen ? 16 : 20, fontWeight: '800', marginBottom: isSmallScreen ? 10 : 16, alignSelf: 'flex-start', width: '100%', color: '#23395d' },
  btn: { width: '100%', paddingVertical: isSmallScreen ? 14 : 18, borderRadius: 10, alignItems: 'center', marginBottom: isSmallScreen ? 8 : 12 },
  dine: { backgroundColor: '#2b6cb0' },
  take: { backgroundColor: '#16a34a' },
  btnText: { color: '#fff', fontWeight: '900', fontSize: isSmallScreen ? 15 : 18 }
});

export default ChooseOrderType;
