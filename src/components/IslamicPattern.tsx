import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, G, Path, Pattern, Polygon, Rect } from 'react-native-svg';

import { Fonts } from '@/src/theme/colors';

interface IslamicPatternProps {
  color?: string;
  opacity?: number;
  size?: number;
}

/**
 * Repeatable 8-pointed Rub el Hizb sacred geometry tile rendered with SVG.
 */
export function IslamicPattern({
  color = '#DFBA49',
  opacity = 0.08,
  size = 56,
}: IslamicPatternProps) {
  const id = `rub-el-hizb-${size}`;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern
            id={id}
            x="0"
            y="0"
            width={size}
            height={size}
            patternUnits="userSpaceOnUse">
            <G opacity={opacity} stroke={color} strokeWidth="0.9" fill="none">
              <Rect
                x={size * 0.25}
                y={size * 0.25}
                width={size * 0.5}
                height={size * 0.5}
              />
              <Rect
                x={size * 0.25}
                y={size * 0.25}
                width={size * 0.5}
                height={size * 0.5}
                transform={`rotate(45 ${size / 2} ${size / 2})`}
              />
              <Path
                d={`M${size / 2} 0 L${size} ${size / 2} L${size / 2} ${size} L0 ${size / 2} Z`}
                strokeOpacity={0.5}
              />
            </G>
          </Pattern>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

interface StarMedallionProps {
  label: string | number;
  size?: number;
  strokeColor: string;
  fillColor?: string;
  textColor: string;
}

/**
 * Ornamental 8-pointed Islamic star medallion used for Surah and Ayah numbering.
 */
export function StarMedallion({
  label,
  size = 40,
  strokeColor,
  fillColor = 'transparent',
  textColor,
}: StarMedallionProps) {
  const half = size / 2;
  const r = size * 0.36;
  const points = (angleOffset: number) =>
    [0, 90, 180, 270]
      .map((deg) => {
        const rad = ((deg + angleOffset) * Math.PI) / 180;
        return `${(half + r * Math.cos(rad)).toFixed(2)},${(half + r * Math.sin(rad)).toFixed(2)}`;
      })
      .join(' ');

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Polygon points={points(0)} fill={fillColor} stroke={strokeColor} strokeWidth={1.4} />
        <Polygon points={points(45)} fill={fillColor} stroke={strokeColor} strokeWidth={1.4} />
      </Svg>
      <Text
        style={{
          fontSize: size >= 38 ? 12 : 10,
          fontFamily: Fonts.bold,
          color: textColor,
          fontVariant: ['tabular-nums'],
        }}>
        {label}
      </Text>
    </View>
  );
}
