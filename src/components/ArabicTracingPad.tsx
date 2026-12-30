import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';

import { useAppTheme } from '@/src/context/ThemeContext';
import { Fonts, Radii } from '@/src/theme/colors';

interface ArabicTracingPadProps {
  letter: string;
  letterName: string;
  onListen: () => void;
  onDrawingChange?: (drawing: boolean) => void;
}

export function ArabicTracingPad({
  letter,
  letterName,
  onListen,
  onDrawingChange,
}: ArabicTracingPadProps) {
  const { colors, isDark } = useAppTheme();
  const [paths, setPaths] = useState<string[]>([]);
  const [currentPath, setCurrentPath] = useState('');
  const drawingRef = useRef(false);
  const currentRef = useRef('');
  const boxRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const onDrawingChangeRef = useRef(onDrawingChange);
  onDrawingChangeRef.current = onDrawingChange;

  const clearPad = () => {
    setPaths([]);
    setCurrentPath('');
    currentRef.current = '';
  };

  useEffect(() => {
    clearPad();
    drawingRef.current = false;
    onDrawingChangeRef.current?.(false);
  }, [letter]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          const { locationX, locationY } = e.nativeEvent;
          drawingRef.current = true;
          onDrawingChangeRef.current?.(true);
          const d = `M ${locationX.toFixed(1)} ${locationY.toFixed(1)}`;
          currentRef.current = d;
          setCurrentPath(d);
        },
        onPanResponderMove: (e) => {
          if (!drawingRef.current) return;
          const { locationX, locationY } = e.nativeEvent;
          const d = `${currentRef.current} L ${locationX.toFixed(1)} ${locationY.toFixed(1)}`;
          currentRef.current = d;
          setCurrentPath(d);
        },
        onPanResponderRelease: () => {
          if (currentRef.current) {
            const done = currentRef.current;
            setPaths((prev) => [...prev, done]);
          }
          drawingRef.current = false;
          currentRef.current = '';
          setCurrentPath('');
          onDrawingChangeRef.current?.(false);
        },
        onPanResponderTerminate: () => {
          drawingRef.current = false;
          currentRef.current = '';
          setCurrentPath('');
          onDrawingChangeRef.current?.(false);
        },
      }),
    []
  );

  // Web pointer fallback so mouse dragging draws smoothly inside browsers
  const getWebLocalPoint = (ev: React.PointerEvent<HTMLDivElement>) => {
    const rect = ev.currentTarget.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  };

  const webHandlers =
    Platform.OS === 'web'
      ? ({
          onPointerDown: (ev: React.PointerEvent<HTMLDivElement>) => {
            ev.preventDefault();
            ev.currentTarget.setPointerCapture?.(ev.pointerId);
            const pt = getWebLocalPoint(ev);
            drawingRef.current = true;
            const d = `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
            currentRef.current = d;
            setCurrentPath(d);
          },
          onPointerMove: (ev: React.PointerEvent<HTMLDivElement>) => {
            if (!drawingRef.current) return;
            const pt = getWebLocalPoint(ev);
            const d = `${currentRef.current} L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
            currentRef.current = d;
            setCurrentPath(d);
          },
          onPointerUp: () => {
            if (currentRef.current) {
              const done = currentRef.current;
              setPaths((prev) => [...prev, done]);
            }
            drawingRef.current = false;
            currentRef.current = '';
            setCurrentPath('');
          },
          style: { touchAction: 'none', userSelect: 'none' },
        } as object)
      : {};

  return (
    <View
      style={[
        styles.wrap,
        { backgroundColor: colors.surface, borderColor: colors.goldBorder },
      ]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          Trace: {letterName} ({letter})
        </Text>
        <View style={styles.headerBtns}>
          <Pressable
            onPress={onListen}
            style={[styles.chipBtn, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="volume-high-outline" size={13} color={colors.primary} />
            <Text style={[styles.chipText, { color: colors.primary }]}>Listen</Text>
          </Pressable>
          <Pressable
            onPress={clearPad}
            style={[styles.chipBtn, { backgroundColor: colors.surfaceElevated }]}>
            <Ionicons name="trash-outline" size={13} color={colors.textSecondary} />
            <Text style={[styles.chipText, { color: colors.textSecondary }]}>Clear</Text>
          </Pressable>
        </View>
      </View>

      <View
        ref={boxRef}
        style={[
          styles.canvas,
          { backgroundColor: isDark ? '#071D17' : '#FBF5E6', borderColor: colors.border },
        ]}
        {...(Platform.OS === 'web' ? webHandlers : panResponder.panHandlers)}>
        {/* Translucent Arabic letter guide (centered independently of SVG layer) */}
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.watermarkWrap]}>
          <Text
            style={[
              styles.watermark,
              { color: isDark ? 'rgba(242,214,123,0.22)' : 'rgba(6,78,59,0.18)' },
            ]}>
            {letter}
          </Text>
        </View>

        {/* Drawing layer */}
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
          <Line
            x1="12%"
            y1="68%"
            x2="88%"
            y2="68%"
            stroke={isDark ? 'rgba(229,193,88,0.24)' : 'rgba(6,78,59,0.2)'}
            strokeWidth={1.5}
            strokeDasharray="6 6"
          />
          {paths.map((p, idx) => (
            <Path
              key={idx}
              d={p}
              fill="none"
              stroke={colors.gold}
              strokeWidth={8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {currentPath ? (
            <Path
              d={currentPath}
              fill="none"
              stroke={colors.gold}
              strokeWidth={8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
        </Svg>

        {paths.length === 0 && !currentPath ? (
          <Text pointerEvents="none" style={[styles.hint, { color: colors.textMuted }]}>
            Draw over the letter with your finger
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 13.5,
  },
  headerBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  chipText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
  },
  canvas: {
    height: 175,
    borderRadius: Radii.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  watermarkWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  watermark: {
    fontFamily: Fonts.arabicBold,
    fontSize: 112,
    lineHeight: 140,
    textAlign: 'center',
    includeFontPadding: false,
  },
  hint: {
    position: 'absolute',
    bottom: 8,
    fontFamily: Fonts.medium,
    fontSize: 10.5,
  },
});
