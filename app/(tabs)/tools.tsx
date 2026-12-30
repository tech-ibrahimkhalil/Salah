import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { Accelerometer, Magnetometer } from 'expo-sensors';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient as SvgLinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { HijriCalendarView } from '@/src/components/HijriCalendarView';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { IslamicPattern } from '@/src/components/IslamicPattern';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { TASBIH_PRESETS } from '@/src/data/duas';
import {
  getCompassCardinal,
  getDistanceToKaabaKm,
  getQiblaBearing,
} from '@/src/services/prayerService';
import { useAppStrings } from '@/src/i18n/translations';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

type ToolTab = 'qibla' | 'tasbih' | 'calendar';

function QiblaPanel() {
  const isFocused = useIsFocused();
  const { colors } = useAppTheme();
  const { settings } = useSettings();
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      setAppActive(state === 'active');
    });
    return () => sub.remove();
  }, []);

  const qiblaBearing = useMemo(() => getQiblaBearing(settings.location), [settings.location]);
  const distanceKm = useMemo(() => getDistanceToKaabaKm(settings.location), [settings.location]);

  const [sensorAvailable, setSensorAvailable] = useState(false);
  const [heading, setHeading] = useState(0);
  const [retryTick, setRetryTick] = useState(0);
  const smoothedHeadingRef = useRef<number | null>(null);
  const accelRef = useRef<{ x: number; y: number; z: number } | null>(null);
  const watchHeadingLiveRef = useRef(false);
  const wasAlignedRef = useRef(false);

  useEffect(() => {
    if (Platform.OS === 'web' || !isFocused || !appActive) {
      if (Platform.OS === 'web') setSensorAvailable(false);
      return;
    }

    let cancelled = false;
    let headingSub: Location.LocationSubscription | null = null;
    let magSub: { remove: () => void } | null = null;
    let accelSub: { remove: () => void } | null = null;
    watchHeadingLiveRef.current = false;

    const applyHeading = (rawDeg: number) => {
      if (!Number.isFinite(rawDeg)) return;
      const normalized = ((rawDeg % 360) + 360) % 360;
      const prev = smoothedHeadingRef.current;
      if (prev === null) {
        smoothedHeadingRef.current = normalized;
        setHeading(normalized);
        return;
      }
      // Circular low-pass smoothing using shortest angular delta in [-180, 180]
      const diff = (((normalized - prev) % 360) + 540) % 360 - 180;
      const next = ((prev + diff * 0.28) % 360 + 360) % 360;
      smoothedHeadingRef.current = next;
      setHeading(next);
    };

    const startCompass = async () => {
      // Engine 1: Immediate Zero-Permission Magnetometer + Accelerometer (tilt-compensated)
      try {
        const [magAvailable, accelAvailable] = await Promise.all([
          Magnetometer.isAvailableAsync(),
          Accelerometer.isAvailableAsync().catch(() => false),
        ]);
        if (cancelled) return;

        if (accelAvailable) {
          Accelerometer.setUpdateInterval(60);
          accelSub = Accelerometer.addListener((a) => {
            if (cancelled) return;
            accelRef.current = a;
          });
        }

        if (magAvailable) {
          Magnetometer.setUpdateInterval(60);
          magSub = Magnetometer.addListener((data) => {
            if (cancelled || watchHeadingLiveRef.current) return;
            let compassHeading: number | null = null;
            const accel = accelRef.current;

            if (accel) {
              // Gravity-up vector (iOS Accelerometer reports opposite sign of Android)
              const gxRaw = Platform.OS === 'ios' ? -accel.x : accel.x;
              const gyRaw = Platform.OS === 'ios' ? -accel.y : accel.y;
              const gzRaw = Platform.OS === 'ios' ? -accel.z : accel.z;
              const gNorm = Math.hypot(gxRaw, gyRaw, gzRaw);

              if (gNorm > 0.2) {
                const gx = gxRaw / gNorm;
                const gy = gyRaw / gNorm;
                const gz = gzRaw / gNorm;

                // H = E x G (East vector)
                const hxRaw = data.y * gz - data.z * gy;
                const hyRaw = data.z * gx - data.x * gz;
                const hzRaw = data.x * gy - data.y * gx;
                const hNorm = Math.hypot(hxRaw, hyRaw, hzRaw);

                if (hNorm > 0.1) {
                  const hx = hxRaw / hNorm;
                  const hy = hyRaw / hNorm;
                  const hz = hzRaw / hNorm;
                  // M = G x H (North vector in device frame)
                  const my = gz * hx - gx * hz;
                  compassHeading = ((Math.atan2(hy, my) * 180) / Math.PI + 360) % 360;
                }
              }
            }

            if (compassHeading === null) {
              // Flat portrait fallback (+Y = top of phone, +X = right edge)
              compassHeading =
                ((Math.atan2(-data.x, data.y) * 180) / Math.PI + 360) % 360;
            }

            setSensorAvailable(true);
            applyHeading(compassHeading);
          });
        }
      } catch {
        // Keep trying OS heading below if available
      }

      // Engine 2: OS Sensor-Fusion Heading upgrade (only when foreground location permission is granted)
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (cancelled) return;
        if (perm.status === 'granted') {
          headingSub = await Location.watchHeadingAsync((h) => {
            if (cancelled) return;
            const raw = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
            if (Number.isFinite(raw) && raw >= 0 && (h.accuracy > 0 || raw > 0)) {
              if (!watchHeadingLiveRef.current) {
                watchHeadingLiveRef.current = true;
                magSub?.remove();
                magSub = null;
                accelSub?.remove();
                accelSub = null;
              }
              setSensorAvailable(true);
              applyHeading(raw);
            }
          });
          if (cancelled) {
            headingSub.remove();
            headingSub = null;
          }
        }
      } catch {
        // Leave Magnetometer + Accelerometer engine running seamlessly
      }
    };

    startCompass();

    return () => {
      cancelled = true;
      headingSub?.remove();
      magSub?.remove();
      accelSub?.remove();
    };
  }, [retryTick, isFocused, appActive]);

  // Shortest angular delta to Qibla in [-180, 180]
  const delta = useMemo(() => {
    let diff = ((qiblaBearing - heading) % 360 + 540) % 360 - 180;
    return diff;
  }, [qiblaBearing, heading]);

  const isAligned = Math.abs(delta) <= 5;

  useEffect(() => {
    if (isAligned && !wasAlignedRef.current && Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    wasAlignedRef.current = isAligned;
  }, [isAligned]);

  const dialSize = 296;
  const cx = dialSize / 2;
  const cy = dialSize / 2;
  const bezelOuterR = 136;
  const bezelInnerR = 122;
  const faceR = 117;

  // Build 3D faceted 8-pointed compass rose star points
  const rosePoints = useMemo(() => {
    const outerLen = 68;
    const innerLen = 22;
    const facets: { pts: string; fill: string }[] = [];
    for (let i = 0; i < 8; i++) {
      const a = ((i * 45 - 90) * Math.PI) / 180;
      const aLeft = ((i * 45 - 112.5) * Math.PI) / 180;
      const aRight = ((i * 45 - 67.5) * Math.PI) / 180;
      const tipX = cx + outerLen * Math.cos(a);
      const tipY = cy + outerLen * Math.sin(a);
      const lX = cx + innerLen * Math.cos(aLeft);
      const lY = cy + innerLen * Math.sin(aLeft);
      const rX = cx + innerLen * Math.cos(aRight);
      const rY = cy + innerLen * Math.sin(aRight);
      const isCardinal = i % 2 === 0;
      facets.push({
        pts: `${cx},${cy} ${tipX.toFixed(1)},${tipY.toFixed(1)} ${lX.toFixed(1)},${lY.toFixed(1)}`,
        fill: isCardinal ? 'rgba(242, 214, 123, 0.34)' : 'rgba(229, 193, 88, 0.16)',
      });
      facets.push({
        pts: `${cx},${cy} ${tipX.toFixed(1)},${tipY.toFixed(1)} ${rX.toFixed(1)},${rY.toFixed(1)}`,
        fill: isCardinal ? 'rgba(130, 96, 20, 0.42)' : 'rgba(10, 62, 48, 0.45)',
      });
    }
    return facets;
  }, [cx, cy]);

  return (
    <View style={styles.panelGap}>
      <LinearGradient
        colors={colors.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.qiblaCard}>
        <IslamicPattern color="#F2D67B" opacity={0.09} size={50} />

        <View
          style={[
            styles.alignBadge,
            {
              backgroundColor: isAligned
                ? '#34C18F'
                : 'rgba(255,255,255,0.14)',
            },
          ]}>
          <Ionicons
            name={isAligned ? 'checkmark-circle' : 'compass'}
            size={14}
            color={isAligned ? '#042C22' : '#F2D67B'}
          />
          <Text
            style={[
              styles.alignBadgeText,
              { color: isAligned ? '#042C22' : '#FAF6EE' },
            ]}>
            {isAligned
              ? 'Aligned with Qibla!'
              : `Turn ${Math.abs(Math.round(delta))}° ${delta > 0 ? 'right' : 'left'}`}
          </Text>
        </View>

        <View style={styles.compassWrap}>
          <Svg width={dialSize} height={dialSize} viewBox={`0 0 ${dialSize} ${dialSize}`}>
            <Defs>
              {/* Floating 3D Drop Shadow */}
              <RadialGradient id="ambientShadow" cx="50%" cy="54%" rx="50%" ry="50%">
                <Stop offset="0%" stopColor="#000000" stopOpacity="0.62" />
                <Stop offset="72%" stopColor="#000000" stopOpacity="0.32" />
                <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </RadialGradient>

              {/* Brushed Metallic Gold Outer Bezel */}
              <SvgLinearGradient id="goldBezelOuter" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#FFF0B0" />
                <Stop offset="22%" stopColor="#D7AA36" />
                <Stop offset="50%" stopColor="#7C5910" />
                <Stop offset="78%" stopColor="#EBC65E" />
                <Stop offset="100%" stopColor="#654608" />
              </SvgLinearGradient>

              {/* Reverse-lit Inner Chamfer Ring */}
              <SvgLinearGradient id="goldBezelInner" x1="100%" y1="100%" x2="0%" y2="0%">
                <Stop offset="0%" stopColor="#F5DC87" />
                <Stop offset="35%" stopColor="#8E6714" />
                <Stop offset="75%" stopColor="#5C4009" />
                <Stop offset="100%" stopColor="#C99D2A" />
              </SvgLinearGradient>

              {/* Recessed Emerald Sunburst Dial */}
              <RadialGradient id="emeraldDial" cx="46%" cy="38%" rx="60%" ry="60%">
                <Stop offset="0%" stopColor="#14795B" />
                <Stop offset="52%" stopColor="#064030" />
                <Stop offset="88%" stopColor="#032118" />
                <Stop offset="100%" stopColor="#01130D" />
              </RadialGradient>

              {/* 3D Inner Rim Depth Shadow */}
              <RadialGradient id="rimShadow" cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="82%" stopColor="#000000" stopOpacity="0" />
                <Stop offset="94%" stopColor="#000000" stopOpacity="0.45" />
                <Stop offset="100%" stopColor="#000000" stopOpacity="0.72" />
              </RadialGradient>

              {/* Needle 3D Left (Specular Gold) & Right (Antique Shade) */}
              <SvgLinearGradient id="needleLight" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#FFF6C4" />
                <Stop offset="55%" stopColor="#ECC454" />
                <Stop offset="100%" stopColor="#B8871B" />
              </SvgLinearGradient>
              <SvgLinearGradient id="needleDark" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#B8871B" />
                <Stop offset="60%" stopColor="#7C560C" />
                <Stop offset="100%" stopColor="#4F3606" />
              </SvgLinearGradient>

              {/* 3D Domed Center Pin */}
              <RadialGradient id="centerPin" cx="38%" cy="32%" rx="60%" ry="60%">
                <Stop offset="0%" stopColor="#FFF8D2" />
                <Stop offset="45%" stopColor="#E5BA48" />
                <Stop offset="85%" stopColor="#866011" />
                <Stop offset="100%" stopColor="#4D3506" />
              </RadialGradient>

              {/* Alignment Emerald Aura */}
              <RadialGradient id="alignedAura" cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="78%" stopColor="#34C18F" stopOpacity="0" />
                <Stop offset="91%" stopColor="#34C18F" stopOpacity="0.55" />
                <Stop offset="100%" stopColor="#34C18F" stopOpacity="0" />
              </RadialGradient>

              {/* Sapphire Glass Glare */}
              <SvgLinearGradient id="glassGlare" x1="20%" y1="0%" x2="60%" y2="100%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
                <Stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.06" />
                <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </SvgLinearGradient>
            </Defs>

            {/* Ambient 3D floating shadow beneath compass */}
            <Ellipse cx={cx} cy={cy + 8} rx={bezelOuterR + 4} ry={bezelOuterR + 2} fill="url(#ambientShadow)" />

            {/* Alignment Glow Halo */}
            {isAligned ? (
              <Circle cx={cx} cy={cy} r={bezelOuterR + 12} fill="url(#alignedAura)" />
            ) : null}

            {/* Outer 3D Gold Bezel Casing */}
            <Circle cx={cx} cy={cy} r={bezelOuterR} fill="url(#goldBezelOuter)" />
            {/* Dark machined groove */}
            <Circle cx={cx} cy={cy} r={bezelOuterR - 4} fill="none" stroke="rgba(42,29,4,0.65)" strokeWidth={1.5} />
            {/* Inner Bevel Chamfer */}
            <Circle cx={cx} cy={cy} r={bezelInnerR + 4} fill="url(#goldBezelInner)" />
            {/* Recessed Emerald Dial Face */}
            <Circle cx={cx} cy={cy} r={faceR} fill="url(#emeraldDial)" />
            {/* Subtle concentric astrolabe track rings */}
            <Circle cx={cx} cy={cy} r={faceR - 14} fill="none" stroke="rgba(229,193,88,0.18)" strokeWidth={0.9} />
            <Circle cx={cx} cy={cy} r={74} fill="none" stroke="rgba(229,193,88,0.22)" strokeWidth={1} />
            <Circle cx={cx} cy={cy} r={42} fill="none" stroke="rgba(229,193,88,0.16)" strokeWidth={0.8} strokeDasharray="3 4" />

            {/* Fixed 12-o'clock golden bezel marker */}
            <Polygon
              points={`${cx},${cy - bezelInnerR + 7} ${cx - 7},${cy - bezelOuterR - 1} ${cx + 7},${cy - bezelOuterR - 1}`}
              fill={isAligned ? '#34C18F' : '#FFF0AE'}
              stroke="#5A3F09"
              strokeWidth={1}
            />

            {/* Rotating Dial Elements (Ticks, Rose, Cardinals, Qibla Needle) */}
            <G
              transform={Platform.OS === 'web' ? `rotate(${-heading} ${cx} ${cy})` : undefined}
              rotation={Platform.OS === 'web' ? undefined : -heading}
              originX={Platform.OS === 'web' ? undefined : cx}
              originY={Platform.OS === 'web' ? undefined : cy}>
              {/* 3D Faceted 8-Pointed Compass Rose */}
              {rosePoints.map((f, i) => (
                <Polygon key={i} points={f.pts} fill={f.fill} />
              ))}

              {/* Fine Degree Ticks (every 5°) */}
              {Array.from({ length: 72 }, (_, i) => {
                const deg = i * 5;
                const rad = ((deg - 90) * Math.PI) / 180;
                const isMajor = deg % 30 === 0;
                const isMid = deg % 10 === 0;
                const r1 = faceR - 2;
                const r2 = isMajor ? faceR - 13 : isMid ? faceR - 8 : faceR - 5;
                return (
                  <Line
                    key={deg}
                    x1={cx + r1 * Math.cos(rad)}
                    y1={cy + r1 * Math.sin(rad)}
                    x2={cx + r2 * Math.cos(rad)}
                    y2={cy + r2 * Math.sin(rad)}
                    stroke={
                      deg === 0
                        ? '#FFF0AE'
                        : isMajor
                        ? '#E5C158'
                        : 'rgba(250,246,238,0.34)'
                    }
                    strokeWidth={deg === 0 ? 2.6 : isMajor ? 1.8 : 0.9}
                  />
                );
              })}

              {/* Cardinal Labels */}
              {[
                { label: 'N', deg: 0, color: '#FFF0AE', size: 15 },
                { label: 'NE', deg: 45, color: 'rgba(250,246,238,0.5)', size: 9 },
                { label: 'E', deg: 90, color: '#FAF6EE', size: 14 },
                { label: 'SE', deg: 135, color: 'rgba(250,246,238,0.5)', size: 9 },
                { label: 'S', deg: 180, color: '#FAF6EE', size: 14 },
                { label: 'SW', deg: 225, color: 'rgba(250,246,238,0.5)', size: 9 },
                { label: 'W', deg: 270, color: '#FAF6EE', size: 14 },
                { label: 'NW', deg: 315, color: 'rgba(250,246,238,0.5)', size: 9 },
              ].map((c) => {
                const rad = ((c.deg - 90) * Math.PI) / 180;
                const rText = c.label.length === 1 ? faceR - 27 : faceR - 26;
                return (
                  <SvgText
                    key={c.label}
                    x={cx + rText * Math.cos(rad)}
                    y={cy + rText * Math.sin(rad) + (c.size > 11 ? 5 : 3)}
                    fill={c.color}
                    fontSize={String(c.size)}
                    fontWeight="bold"
                    textAnchor="middle">
                    {c.label}
                  </SvgText>
                );
              })}

              {/* 3D Sculpted Split-Facet Qibla Needle */}
              <G
                transform={Platform.OS === 'web' ? `rotate(${qiblaBearing} ${cx} ${cy})` : undefined}
                rotation={Platform.OS === 'web' ? undefined : qiblaBearing}
                originX={Platform.OS === 'web' ? undefined : cx}
                originY={Platform.OS === 'web' ? undefined : cy}>
                {/* Needle Cast Shadow (offset slightly down-right) */}
                <Polygon
                  points={`${cx + 3},${cy - faceR + 28} ${cx - 8},${cy + 5} ${cx + 15},${cy + 5}`}
                  fill="rgba(0,0,0,0.42)"
                />
                <Polygon
                  points={`${cx + 3},${cy + 52} ${cx - 5},${cy + 5} ${cx + 11},${cy + 5}`}
                  fill="rgba(0,0,0,0.34)"
                />

                {/* Tail (3D faceted slate/silver) */}
                <Polygon
                  points={`${cx},${cy + 48} ${cx - 7.5},${cy} ${cx},${cy}`}
                  fill="#9CB0A8"
                />
                <Polygon
                  points={`${cx},${cy + 48} ${cx + 7.5},${cy} ${cx},${cy}`}
                  fill="#445A52"
                />

                {/* Main Pointer Needle (Split-Facet 3D Gold!) */}
                <Polygon
                  points={`${cx},${cy - faceR + 26} ${cx - 10.5},${cy} ${cx},${cy}`}
                  fill={isAligned ? '#5CE4B4' : 'url(#needleLight)'}
                />
                <Polygon
                  points={`${cx},${cy - faceR + 26} ${cx + 10.5},${cy} ${cx},${cy}`}
                  fill={isAligned ? '#1A986E' : 'url(#needleDark)'}
                />
                {/* Crisp center spine highlight */}
                <Line
                  x1={cx}
                  y1={cy - faceR + 28}
                  x2={cx}
                  y2={cy}
                  stroke={isAligned ? '#D0FFF0' : '#FFF8D6'}
                  strokeWidth={0.9}
                  opacity={0.75}
                />

                {/* Isometric 3D Kaaba Cube at Needle Tip (counter-rotated to always stay upright) */}
                <G
                  transform={
                    Platform.OS === 'web'
                      ? `translate(${cx} ${cy - faceR + 13}) rotate(${heading - qiblaBearing})`
                      : undefined
                  }
                  x={Platform.OS === 'web' ? undefined : cx}
                  y={Platform.OS === 'web' ? undefined : cy - faceR + 13}
                  rotation={Platform.OS === 'web' ? undefined : heading - qiblaBearing}>
                  {/* Drop shadow behind Kaaba */}
                  <Ellipse cx={1} cy={8} rx={10} ry={4.5} fill="rgba(0,0,0,0.48)" />
                  {/* Top roof diamond */}
                  <Polygon points="0,-9 10,-4 0,1 -10,-4" fill="#2A2F2C" stroke="#E5C158" strokeWidth={0.7} />
                  {/* Left front wall (lighter charcoal) */}
                  <Polygon points="-10,-4 0,1 0,11 -10,6" fill="#1C201E" stroke="#4D4328" strokeWidth={0.4} />
                  {/* Right front wall (deeper obsidian shade) */}
                  <Polygon points="10,-4 0,1 0,11 10,6" fill="#0B0E0D" stroke="#4D4328" strokeWidth={0.4} />
                  {/* Golden Kiswah Hizam band wrapping left & right walls */}
                  <Polygon points="-10,-0.5 0,4.5 0,6.6 -10,1.6" fill="#F2D67B" />
                  <Polygon points="10,-0.5 0,4.5 0,6.6 10,1.6" fill="#B98E19" />
                  {/* Tiny golden Kaaba door */}
                  <Polygon points="3.5,4.2 6.8,2.5 6.8,7.3 3.5,9" fill="#DFBA49" />
                </G>
              </G>
            </G>

            {/* Recessed Inner Rim Ambient-Occlusion Shadow */}
            <Circle cx={cx} cy={cy} r={faceR} fill="url(#rimShadow)" />

            {/* 3D Domed Center Jewel Cap */}
            <Circle cx={cx + 1.5} cy={cy + 2.5} r={12.5} fill="rgba(0,0,0,0.45)" />
            <Circle cx={cx} cy={cy} r={12} fill="url(#centerPin)" stroke="#6B4D09" strokeWidth={1} />
            <Circle cx={cx} cy={cy} r={5} fill="#064030" stroke="#F5DC87" strokeWidth={1} />
            <Circle cx={cx - 1.5} cy={cy - 1.5} r={1.8} fill="#FFF8D2" opacity={0.8} />

            {/* Curved Sapphire Glass Reflection (upper-left arc) */}
            <Path
              d={`M ${cx - faceR + 18} ${cy - 18} A ${faceR - 14} ${faceR - 14} 0 0 1 ${cx + faceR - 26} ${cy - 54} Q ${cx - 8} ${cy - 48} ${cx - faceR + 18} ${cy - 18} Z`}
              fill="url(#glassGlare)"
            />
          </Svg>
        </View>

        <View style={styles.qiblaStats}>
          <View style={styles.qiblaStatItem}>
            <Text style={styles.qiblaStatLabel}>QIBLA BEARING</Text>
            <Text style={styles.qiblaStatVal}>
              {Math.round(qiblaBearing)}° {getCompassCardinal(qiblaBearing)}
            </Text>
          </View>
          <View style={styles.qiblaDivider} />
          <View style={styles.qiblaStatItem}>
            <Text style={styles.qiblaStatLabel}>DISTANCE TO KAABA</Text>
            <Text style={styles.qiblaStatVal}>
              {distanceKm.toLocaleString()} km
            </Text>
          </View>
        </View>

        {/* Nearby Masjid Finder */}
        <Pressable
          onPress={() => {
            const { latitude, longitude } = settings.location;
            const url =
              Platform.OS === 'ios'
                ? `https://maps.apple.com/?q=Masjid&ll=${latitude},${longitude}`
                : `https://www.google.com/maps/search/masjid/@${latitude},${longitude},15z`;
            Linking.openURL(url).catch(() => {});
          }}
          accessibilityRole="link"
          accessibilityLabel="Find nearby Masjids on map"
          style={({ pressed }) => [
            styles.masjidFinderBtn,
            pressed && { opacity: 0.85 },
          ]}>
          <Ionicons name="location-outline" size={15} color="#043528" />
          <Text style={styles.masjidFinderText}>Find Nearby Masjids</Text>
          <Ionicons name="open-outline" size={13} color="#043528" />
        </Pressable>
      </LinearGradient>

      {/* Info / Simulator Card */}
      <View
        style={[
          styles.infoCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        <View style={styles.infoTitleRow}>
          <Ionicons
            name={sensorAvailable ? 'phone-portrait-outline' : 'information-circle-outline'}
            size={18}
            color={colors.primary}
          />
          <Text style={[styles.infoTitle, { color: colors.text, flex: 1 }]}>
            {sensorAvailable
              ? `Live Compass Active • Heading ${Math.round(heading)}° ${getCompassCardinal(heading)}`
              : 'Compass Simulator Mode'}
          </Text>
          {Platform.OS !== 'web' ? (
            <Pressable
              onPress={() => {
                smoothedHeadingRef.current = null;
                watchHeadingLiveRef.current = false;
                setRetryTick((t) => t + 1);
              }}
              style={[
                styles.recalibrateBtn,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}>
              <Ionicons name="refresh" size={12} color={colors.gold} />
              <Text style={[styles.recalibrateText, { color: colors.text }]}>
                Recalibrate
              </Text>
            </Pressable>
          ) : null}
        </View>
        <Text style={[styles.infoDesc, { color: colors.textMuted }]}>
          {sensorAvailable
            ? `Hold your phone flat and rotate until the golden Kaaba needle aligns straight up (${Math.round(qiblaBearing)}° from True North).`
            : `Your current device/browser doesn’t expose a live magnetometer. Use the controls below to preview facing different directions relative to ${settings.location.city}.`}
        </Text>

        {!sensorAvailable ? (
          <View style={styles.simControls}>
            {[
              { label: 'North (0°)', val: 0 },
              { label: 'East (90°)', val: 90 },
              { label: 'West (270°)', val: 270 },
              { label: 'Face Qibla', val: qiblaBearing },
            ].map((btn) => (
              <Pressable
                key={btn.label}
                onPress={() => setHeading(btn.val)}
                style={[
                  styles.simBtn,
                  {
                    backgroundColor:
                      Math.abs(((btn.val - heading + 540) % 360) - 180) < 1
                        ? colors.primary
                        : colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}>
                <Text
                  style={{
                    fontFamily: Fonts.semiBold,
                    fontSize: 12,
                    color:
                      Math.abs(((btn.val - heading + 540) % 360) - 180) < 1
                        ? '#FAF6EE'
                        : colors.text,
                  }}>
                  {btn.label}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

function TasbihPanel() {
  const { colors } = useAppTheme();
  const { settings, updateTasbih } = useSettings();

  const activePreset =
    TASBIH_PRESETS.find((p) => p.id === settings.tasbih.presetId) ?? TASBIH_PRESETS[0];

  const handleSelectPreset = (presetId: string) => {
    updateTasbih({ presetId, count: 0 });
  };

  const handleIncrement = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    const nextCount = settings.tasbih.count + 1;
    if (nextCount >= activePreset.target) {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      updateTasbih({
        count: 0,
        rounds: settings.tasbih.rounds + 1,
        total: settings.tasbih.total + 1,
      });
    } else {
      updateTasbih({
        count: nextCount,
        total: settings.tasbih.total + 1,
      });
    }
  };

  const [confirmResetAll, setConfirmResetAll] = useState(false);

  const handleResetCount = () => {
    updateTasbih({ count: 0 });
  };

  const handleResetAll = () => {
    if (Platform.OS === 'web') {
      if (!confirmResetAll) {
        setConfirmResetAll(true);
        setTimeout(() => setConfirmResetAll(false), 3500);
        return;
      }
      setConfirmResetAll(false);
      updateTasbih({ count: 0, rounds: 0, total: 0 });
      return;
    }
    Alert.alert(
      'Reset All Tasbih?',
      'This will reset your current count, completed rounds, and total Dhikr to 0.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset All',
          style: 'destructive',
          onPress: () => updateTasbih({ count: 0, rounds: 0, total: 0 }),
        },
      ]
    );
  };

  const ringSize = 276;
  const cx = ringSize / 2;
  const cy = ringSize / 2;
  const outerBezelR = 126;
  const channelR = 104;
  const domeR = 81;
  const progress = Math.min(1, settings.tasbih.count / Math.max(1, activePreset.target));
  const circumference = 2 * Math.PI * channelR;
  const strokeDashoffset = circumference * (1 - progress);

  // 33 sculpted 3D Tasbih pearls around the recessed channel (or 36 for target 100)
  const beadCount = activePreset.target === 100 ? 36 : activePreset.target === 34 ? 34 : 33;
  const filledBeads =
    settings.tasbih.count === 0
      ? 0
      : Math.min(
          beadCount,
          Math.max(1, Math.round((settings.tasbih.count / Math.max(1, activePreset.target)) * beadCount))
        );
  const beadRadius = beadCount >= 36 ? 5.6 : 6.1;

  const beads = useMemo(() => {
    return Array.from({ length: beadCount }, (_, i) => {
      const deg = (i / beadCount) * 360 - 90;
      const rad = (deg * Math.PI) / 180;
      return {
        idx: i,
        x: cx + channelR * Math.cos(rad),
        y: cy + channelR * Math.sin(rad),
      };
    });
  }, [beadCount, cx, cy, channelR]);

  return (
    <View style={styles.panelGap}>
      {/* Preset Dhikr Picker */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}>
        {TASBIH_PRESETS.map((p) => {
          const active = p.id === activePreset.id;
          return (
            <Pressable
              key={p.id}
              onPress={() => handleSelectPreset(p.id)}
              style={[
                styles.presetPill,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}>
              <Text
                style={[
                  styles.presetTitle,
                  { color: active ? '#FAF6EE' : colors.text },
                ]}>
                {p.transliteration}
              </Text>
              <Text
                style={[
                  styles.presetTarget,
                  { color: active ? '#F2D67B' : colors.textMuted },
                ]}>
                Target {p.target}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Main 3D Counter Card */}
      <LinearGradient
        colors={colors.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.tasbihCard,
          { borderColor: 'rgba(229,193,88,0.38)' },
        ]}>
        <IslamicPattern color="#F2D67B" opacity={0.08} size={50} />

        <Text style={[styles.dhikrArabic, { color: '#F2D67B' }]}>
          {activePreset.arabic}
        </Text>
        <Text style={[styles.dhikrTranslit, { color: '#FAF6EE' }]}>
          {activePreset.transliteration}
        </Text>
        <Text style={[styles.dhikrMeaning, { color: 'rgba(250,246,238,0.74)' }]}>
          {activePreset.translation}
        </Text>

        {/* 3D Sculpted Gold & Emerald Tasbih Medallion */}
        <Pressable
          onPress={handleIncrement}
          style={({ pressed }) => [
            styles.ringTapArea,
            pressed && { transform: [{ scale: 0.95 }] },
          ]}>
          <Svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`} style={StyleSheet.absoluteFill}>
            <Defs>
              {/* Floating Ambient Shadow */}
              <RadialGradient id="tasbihShadow" cx="50%" cy="54%" rx="50%" ry="50%">
                <Stop offset="0%" stopColor="#000000" stopOpacity="0.65" />
                <Stop offset="70%" stopColor="#000000" stopOpacity="0.34" />
                <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </RadialGradient>

              {/* Brushed Metallic Gold Outer Bezel */}
              <SvgLinearGradient id="tasbihBezelOuter" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#FFF1B5" />
                <Stop offset="24%" stopColor="#D7AA36" />
                <Stop offset="50%" stopColor="#77540E" />
                <Stop offset="78%" stopColor="#EBC65E" />
                <Stop offset="100%" stopColor="#5C3F08" />
              </SvgLinearGradient>

              {/* Reverse-lit Chamfer Rim */}
              <SvgLinearGradient id="tasbihBezelInner" x1="100%" y1="100%" x2="0%" y2="0%">
                <Stop offset="0%" stopColor="#F5DC87" />
                <Stop offset="40%" stopColor="#866011" />
                <Stop offset="80%" stopColor="#4F3606" />
                <Stop offset="100%" stopColor="#C99D2A" />
              </SvgLinearGradient>

              {/* Deep Recessed Bead Channel */}
              <RadialGradient id="tasbihChannel" cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="66%" stopColor="#01120C" />
                <Stop offset="84%" stopColor="#052E22" />
                <Stop offset="96%" stopColor="#021710" />
                <Stop offset="100%" stopColor="#010C08" />
              </RadialGradient>

              {/* Glowing Metallic Gold Arc */}
              <SvgLinearGradient id="tasbihProgressGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#FFF3B8" />
                <Stop offset="50%" stopColor="#E5BA48" />
                <Stop offset="100%" stopColor="#B8871B" />
              </SvgLinearGradient>

              {/* 3D Polished Gold Pearl (Counted Bead) */}
              <RadialGradient id="tasbihBeadGold" cx="34%" cy="28%" rx="65%" ry="65%">
                <Stop offset="0%" stopColor="#FFFCE0" />
                <Stop offset="32%" stopColor="#F5D06A" />
                <Stop offset="72%" stopColor="#B88619" />
                <Stop offset="100%" stopColor="#5C4007" />
              </RadialGradient>

              {/* 3D Glossy Dark-Jade Bead (Uncounted) */}
              <RadialGradient id="tasbihBeadJade" cx="34%" cy="28%" rx="65%" ry="65%">
                <Stop offset="0%" stopColor="#3B8D74" />
                <Stop offset="36%" stopColor="#12503E" />
                <Stop offset="78%" stopColor="#06291F" />
                <Stop offset="100%" stopColor="#02130E" />
              </RadialGradient>

              {/* Active Lead Bead Aura */}
              <RadialGradient id="tasbihLeadGlow" cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="0%" stopColor="#F5D46B" stopOpacity="0.85" />
                <Stop offset="55%" stopColor="#E5B940" stopOpacity="0.28" />
                <Stop offset="100%" stopColor="#E5B940" stopOpacity="0" />
              </RadialGradient>

              {/* Raised 3D Emerald Center Dome */}
              <RadialGradient id="tasbihDome" cx="40%" cy="30%" rx="68%" ry="68%">
                <Stop offset="0%" stopColor="#1E9671" />
                <Stop offset="45%" stopColor="#09523D" />
                <Stop offset="82%" stopColor="#042E22" />
                <Stop offset="100%" stopColor="#021A13" />
              </RadialGradient>

              {/* Curved Specular Glass Sheen */}
              <SvgLinearGradient id="tasbihGlare" x1="25%" y1="0%" x2="55%" y2="100%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.26" />
                <Stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.06" />
                <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </SvgLinearGradient>
            </Defs>

            {/* Ambient Floating Shadow */}
            <Ellipse cx={cx} cy={cy + 9} rx={outerBezelR + 6} ry={outerBezelR + 3} fill="url(#tasbihShadow)" />

            {/* Outer 3D Brushed Gold Bezel */}
            <Circle cx={cx} cy={cy} r={outerBezelR} fill="url(#tasbihBezelOuter)" />
            <Circle cx={cx} cy={cy} r={outerBezelR - 4} fill="none" stroke="rgba(42,29,4,0.65)" strokeWidth={1.5} />
            <Circle cx={cx} cy={cy} r={outerBezelR - 7} fill="url(#tasbihBezelInner)" />

            {/* Recessed Bead Channel Groove */}
            <Circle cx={cx} cy={cy} r={outerBezelR - 11} fill="url(#tasbihChannel)" />

            {/* Subtle Glowing Progress Arc Behind Beads */}
            <Circle
              cx={cx}
              cy={cy}
              r={channelR}
              stroke="rgba(229,193,88,0.12)"
              strokeWidth={14}
              fill="none"
            />
            {progress > 0 ? (
              <Circle
                cx={cx}
                cy={cy}
                r={channelR}
                stroke="url(#tasbihProgressGold)"
                strokeWidth={5}
                opacity={0.55}
                fill="none"
                strokeDasharray={`${circumference} ${circumference}`}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                transform={`rotate(-90 ${cx} ${cy})`}
              />
            ) : null}

            {/* 33 Sculpted 3D Tasbih Pearls */}
            {beads.map((b) => {
              const isCounted = b.idx < filledBeads;
              const isLead = filledBeads > 0 && b.idx === filledBeads - 1;
              return (
                <G key={b.idx}>
                  {isLead ? (
                    <Circle cx={b.x} cy={b.y} r={beadRadius + 6.5} fill="url(#tasbihLeadGlow)" />
                  ) : null}
                  {/* Bead drop shadow */}
                  <Circle
                    cx={b.x + 1}
                    cy={b.y + 1.8}
                    r={beadRadius}
                    fill="rgba(0,0,0,0.52)"
                  />
                  {/* Spherical 3D bead */}
                  <Circle
                    cx={b.x}
                    cy={b.y}
                    r={isLead ? beadRadius + 1.1 : beadRadius}
                    fill={isCounted ? 'url(#tasbihBeadGold)' : 'url(#tasbihBeadJade)'}
                    stroke={isCounted ? 'rgba(255,244,196,0.45)' : 'rgba(60,140,115,0.22)'}
                    strokeWidth={0.6}
                  />
                  {/* Pinpoint specular highlight */}
                  <Circle
                    cx={b.x - beadRadius * 0.34}
                    cy={b.y - beadRadius * 0.36}
                    r={isCounted ? 1.55 : 1.1}
                    fill="#FFFFFF"
                    opacity={isCounted ? 0.78 : 0.32}
                  />
                </G>
              );
            })}

            {/* Raised 3D Tactile Center Dome Button */}
            <Circle cx={cx + 2} cy={cy + 5} r={domeR + 2} fill="rgba(0,0,0,0.58)" />
            {/* Inner Gold Trim Ring */}
            <Circle cx={cx} cy={cy} r={domeR + 2.5} fill="url(#tasbihBezelOuter)" />
            {/* Emerald Dome Surface */}
            <Circle cx={cx} cy={cy} r={domeR} fill="url(#tasbihDome)" />
            {/* Fine Engraved Concentric Gold Ring */}
            <Circle
              cx={cx}
              cy={cy}
              r={domeR - 9}
              fill="none"
              stroke="rgba(242,214,123,0.25)"
              strokeWidth={1}
              strokeDasharray="3 4"
            />
            {/* Curved Glass Specular Sheen */}
            <Path
              d={`M ${cx - domeR + 12} ${cy - 8} A ${domeR - 8} ${domeR - 8} 0 0 1 ${cx + domeR - 18} ${cy - 34} Q ${cx - 4} ${cy - 30} ${cx - domeR + 12} ${cy - 8} Z`}
              fill="url(#tasbihGlare)"
            />
          </Svg>

          <View style={styles.ringCenter}>
            <Text style={[styles.tasbihCount, { color: '#FAF6EE' }]}>
              {settings.tasbih.count}
            </Text>
            <Text style={[styles.tasbihTarget, { color: 'rgba(250,246,238,0.78)' }]}>
              of {activePreset.target}
            </Text>
            <Text style={[styles.tapHint, { color: '#F2D67B' }]}>
              TAP TO COUNT
            </Text>
          </View>
        </Pressable>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.tasbihStatBox}>
            <Text style={[styles.statVal, { color: '#FAF6EE' }]}>
              {settings.tasbih.rounds}
            </Text>
            <Text style={[styles.statLbl, { color: '#F2D67B' }]}>Rounds</Text>
          </View>
          <View style={styles.tasbihStatDivider} />
          <View style={styles.tasbihStatBox}>
            <Text style={[styles.statVal, { color: '#FAF6EE' }]}>
              {settings.tasbih.total}
            </Text>
            <Text style={[styles.statLbl, { color: '#F2D67B' }]}>Total Dhikr</Text>
          </View>
        </View>

        <View style={styles.resetRow}>
          <Pressable
            onPress={handleResetCount}
            style={({ pressed }) => [
              styles.tasbihResetBtn,
              pressed && { opacity: 0.8 },
            ]}>
            <Ionicons name="refresh" size={16} color="#FAF6EE" />
            <Text style={[styles.resetBtnText, { color: '#FAF6EE' }]}>
              Reset Ring
            </Text>
          </Pressable>
          <Pressable
            onPress={handleResetAll}
            style={({ pressed }) => [
              styles.tasbihResetGoldBtn,
              pressed && { opacity: 0.85 },
            ]}>
            <Ionicons name="trash-outline" size={15} color="#042C22" />
            <Text style={[styles.resetBtnText, { color: '#042C22' }]}>
              {confirmResetAll ? 'Tap Again' : 'Reset All'}
            </Text>
          </Pressable>
        </View>
      </LinearGradient>
    </View>
  );
}

export default function ToolsScreen() {
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const { colors } = useAppTheme();
  const { t } = useAppStrings();
  const [activeTab, setActiveTab] = useState<ToolTab>(
    tab === 'tasbih' || tab === 'calendar' ? tab : 'qibla'
  );

  useEffect(() => {
    if (tab === 'tasbih' || tab === 'calendar' || tab === 'qibla') {
      setActiveTab(tab);
    }
  }, [tab]);

  return (
    <ScreenContainer style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <Text style={[styles.pageTitle, { color: colors.text }]}>
          {t.toolsTitle}
        </Text>
        <Text style={[styles.pageSub, { color: colors.textMuted }]}>
          {t.toolsSub}
        </Text>

        {/* Segmented Control */}
        <View
          style={[
            styles.segmentWrap,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          {(
            [
              { key: 'qibla', label: t.toolQibla, icon: 'compass-outline' },
              { key: 'tasbih', label: t.toolTasbih, icon: 'radio-button-on-outline' },
              { key: 'calendar', label: t.toolCalendar, icon: 'calendar-outline' },
            ] as {
              key: ToolTab;
              label: string;
              icon: React.ComponentProps<typeof Ionicons>['name'];
            }[]
          ).map((seg) => {
            const active = activeTab === seg.key;
            return (
              <Pressable
                key={seg.key}
                onPress={() => setActiveTab(seg.key)}
                style={[
                  styles.segmentBtn,
                  active && { backgroundColor: colors.primary },
                ]}>
                <Ionicons
                  name={seg.icon}
                  size={16}
                  color={active ? '#F2D67B' : colors.textMuted}
                />
                <Text
                  style={[
                    styles.segmentLabel,
                    { color: active ? '#FAF6EE' : colors.textSecondary },
                  ]}>
                  {seg.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {activeTab === 'qibla' ? <QiblaPanel /> : null}
        {activeTab === 'tasbih' ? <TasbihPanel /> : null}
        {activeTab === 'calendar' ? <HijriCalendarView /> : null}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 32,
    gap: 14,
  },
  pageTitle: {
    fontFamily: Fonts.bold,
    fontSize: 25,
  },
  pageSub: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    marginTop: -10,
  },
  segmentWrap: {
    flexDirection: 'row',
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radii.md,
  },
  segmentLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },
  panelGap: {
    gap: 14,
  },
  qiblaCard: {
    borderRadius: 26,
    paddingVertical: 24,
    paddingHorizontal: 18,
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(229,193,88,0.38)',
  },
  alignBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  alignBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
  },
  compassWrap: {
    marginVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qiblaStats: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderRadius: Radii.lg,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(242,214,123,0.22)',
  },
  qiblaStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  qiblaDivider: {
    width: 1,
    backgroundColor: 'rgba(242,214,123,0.25)',
  },
  qiblaStatLabel: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    letterSpacing: 1,
    color: '#F2D67B',
  },
  qiblaStatVal: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: '#FAF6EE',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  masjidFinderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    backgroundColor: '#E5C158',
    width: '100%',
  },
  masjidFinderText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: '#043528',
  },
  infoCard: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: 10,
  },
  infoTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  infoTitle: {
    fontFamily: Fonts.bold,
    fontSize: 14,
  },
  recalibrateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  recalibrateText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
  },
  infoDesc: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 19,
  },
  simControls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  simBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  presetPill: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  presetTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },
  presetTarget: {
    fontFamily: Fonts.regular,
    fontSize: 10,
    marginTop: 1,
  },
  tasbihCard: {
    borderRadius: 26,
    borderWidth: 1,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: 8,
    overflow: 'hidden',
  },
  dhikrArabic: {
    fontFamily: Fonts.arabicBold,
    fontSize: 34,
    textAlign: 'center',
  },
  dhikrTranslit: {
    fontFamily: Fonts.bold,
    fontSize: 18,
  },
  dhikrMeaning: {
    fontFamily: Fonts.regular,
    fontSize: 13,
  },
  ringTapArea: {
    width: 276,
    height: 276,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  ringCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tasbihCount: {
    fontFamily: Fonts.bold,
    fontSize: 54,
    fontVariant: ['tabular-nums'],
    lineHeight: 60,
  },
  tasbihTarget: {
    fontFamily: Fonts.medium,
    fontSize: 13,
  },
  tapHint: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.2,
    marginTop: 8,
  },
  statsRow: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderRadius: Radii.lg,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(242,214,123,0.22)',
  },
  tasbihStatBox: {
    flex: 1,
    alignItems: 'center',
  },
  tasbihStatDivider: {
    width: 1,
    backgroundColor: 'rgba(242,214,123,0.25)',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  statVal: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  resetRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginTop: 6,
  },
  tasbihResetBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: Radii.pill,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderColor: 'rgba(255,255,255,0.2)',
  },
  tasbihResetGoldBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: Radii.pill,
    backgroundColor: '#E5C158',
  },
  resetBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  resetBtnText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },
});
