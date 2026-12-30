import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useSettings } from '@/src/context/SettingsContext';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { useAppTheme } from '@/src/context/ThemeContext';
import { GLOBAL_CITIES } from '@/src/data/cities';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';
import type { CityPreset } from '@/src/types';

interface LocationPickerModalProps {
  visible: boolean;
  onClose: () => void;
}

export function LocationPickerModal({ visible, onClose }: LocationPickerModalProps) {
  const { colors } = useAppTheme();
  const { settings, setLocation } = useSettings();
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [manualCity, setManualCity] = useState('');
  const [manualLat, setManualLat] = useState(String(settings.location.latitude));
  const [manualLon, setManualLon] = useState(String(settings.location.longitude));

  useEffect(() => {
    if (!visible) return;
    setManualLat(String(settings.location.latitude));
    setManualLon(String(settings.location.longitude));
    setGpsError(null);
  }, [visible, settings.location.latitude, settings.location.longitude]);

  const filteredCities = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GLOBAL_CITIES;
    return GLOBAL_CITIES.filter(
      (c) => c.city.toLowerCase().includes(q) || c.country.toLowerCase().includes(q)
    );
  }, [query]);

  const handleUseGps = async () => {
    setLocating(true);
    setGpsError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setGpsError('Location permission was denied. Please choose a city below.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = pos.coords;
      let city = 'Current Location';
      let country = `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
      try {
        const geo = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (geo && geo.length > 0) {
          const g = geo[0];
          city = g.city || g.subregion || g.region || city;
          country = g.country || country;
        }
      } catch {
        // Coordinates still accurate even if reverse geocoding fails
      }
      setLocation({ city, country, latitude, longitude, source: 'gps' });
      onClose();
    } catch {
      setGpsError('Could not detect GPS location on this device. Please select a city.');
    } finally {
      setLocating(false);
    }
  };

  const handleSelectCity = (preset: CityPreset) => {
    setLocation(
      {
        city: preset.city,
        country: preset.country,
        latitude: preset.latitude,
        longitude: preset.longitude,
        source: 'city',
      },
      preset.recommendedMethod
    );
    onClose();
  };

  const handleApplyManual = () => {
    const coordPattern = /^[-+]?\d+(?:\.\d+)?$/;
    const latStr = manualLat.trim();
    const lonStr = manualLon.trim();
    const lat = Number(latStr);
    const lon = Number(lonStr);
    if (
      !coordPattern.test(latStr) ||
      !coordPattern.test(lonStr) ||
      !Number.isFinite(lat) ||
      lat < -90 ||
      lat > 90 ||
      !Number.isFinite(lon) ||
      lon < -180 ||
      lon > 180
    ) {
      setGpsError('Enter valid latitude (-90 to 90) and longitude (-180 to 180).');
      return;
    }
    setGpsError(null);
    setLocation({
      city: manualCity.trim() || 'Custom Location',
      country: `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
      latitude: lat,
      longitude: lon,
      source: 'manual',
    });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <ScreenContainer includeBottom style={[styles.container, { backgroundColor: colors.background }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Prayer Location</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Current: {settings.location.city}, {settings.location.country}
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: colors.surfaceElevated }]}>
            <Ionicons name="close" size={22} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.controls}>
          <Pressable
            onPress={handleUseGps}
            disabled={locating}
            style={({ pressed }) => [
              styles.gpsBtn,
              { backgroundColor: colors.primary },
              pressed && { opacity: 0.9 },
            ]}>
            {locating ? (
              <ActivityIndicator color="#FAF6EE" size="small" />
            ) : (
              <Ionicons name="locate" size={18} color={colors.goldBright} />
            )}
            <Text style={styles.gpsBtnText}>
              {locating ? 'Detecting GPS...' : 'Use Current GPS Location'}
            </Text>
          </Pressable>

          {gpsError ? (
            <View style={[styles.errorBox, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}>
              <Ionicons name="information-circle" size={16} color={colors.warning} />
              <Text style={[styles.errorText, { color: colors.text }]}>{gpsError}</Text>
            </View>
          ) : null}

          <View
            style={[
              styles.searchWrap,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search city or country..."
              placeholderTextColor={colors.textMuted}
              style={[styles.searchInput, { color: colors.text }]}
            />
            {query.length > 0 ? (
              <Pressable onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>

          <Pressable
            onPress={() => setShowManual((v) => !v)}
            style={styles.manualToggle}>
            <Ionicons
              name={showManual ? 'chevron-up' : 'options-outline'}
              size={15}
              color={colors.primary}
            />
            <Text style={[styles.manualToggleText, { color: colors.primary }]}>
              {showManual ? 'Hide manual coordinates' : 'Enter manual latitude / longitude'}
            </Text>
          </Pressable>

          {showManual ? (
            <View
              style={[
                styles.manualCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <TextInput
                value={manualCity}
                onChangeText={setManualCity}
                placeholder="City label (optional)"
                placeholderTextColor={colors.textMuted}
                style={[styles.manualInput, { color: colors.text, borderColor: colors.border }]}
              />
              <View style={styles.latLonRow}>
                <TextInput
                  value={manualLat}
                  onChangeText={setManualLat}
                  placeholder="Latitude"
                  keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric'}
                  placeholderTextColor={colors.textMuted}
                  style={[styles.manualInput, { flex: 1, color: colors.text, borderColor: colors.border }]}
                />
                <TextInput
                  value={manualLon}
                  onChangeText={setManualLon}
                  placeholder="Longitude"
                  keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric'}
                  placeholderTextColor={colors.textMuted}
                  style={[styles.manualInput, { flex: 1, color: colors.text, borderColor: colors.border }]}
                />
              </View>
              <Pressable
                onPress={handleApplyManual}
                style={[styles.applyBtn, { backgroundColor: colors.gold }]}>
                <Text style={styles.applyBtnText}>Apply Coordinates</Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        <FlatList
          data={filteredCities}
          keyExtractor={(item) => `${item.city}-${item.country}`}
          contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingBottom: 32 }}
          renderItem={({ item }) => {
            const active =
              settings.location.city === item.city &&
              settings.location.country === item.country;
            return (
              <Pressable
                onPress={() => handleSelectCity(item)}
                style={({ pressed }) => [
                  styles.cityRow,
                  {
                    backgroundColor: active ? colors.primarySoft : colors.surface,
                    borderColor: active ? colors.primary : colors.borderSubtle,
                  },
                  pressed && { opacity: 0.8 },
                ]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cityName, { color: colors.text }]}>{item.city}</Text>
                  <Text style={[styles.cityCountry, { color: colors.textMuted }]}>
                    {item.country} • {item.latitude.toFixed(2)}°, {item.longitude.toFixed(2)}°
                  </Text>
                </View>
                {active ? (
                  <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
                ) : (
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                )}
              </Pressable>
            );
          }}
        />
        </KeyboardAvoidingView>
      </ScreenContainer>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 20,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controls: {
    padding: Spacing.lg,
    gap: 10,
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: Radii.lg,
  },
  gpsBtnText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: '#FAF6EE',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 12,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    padding: 0,
  },
  manualToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  manualToggleText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
  },
  manualCard: {
    padding: 12,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: 8,
  },
  latLonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  manualInput: {
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontFamily: Fonts.regular,
    fontSize: 14,
  },
  applyBtn: {
    paddingVertical: 10,
    borderRadius: Radii.md,
    alignItems: 'center',
  },
  applyBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: '#042C22',
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: Radii.lg,
    borderWidth: 1,
    marginBottom: 8,
  },
  cityName: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
  },
  cityCountry: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    marginTop: 2,
  },
});
