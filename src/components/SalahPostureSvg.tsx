import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

import { useAppTheme } from '@/src/context/ThemeContext';
import type { PostureType } from '@/src/types';

interface SalahPostureSvgProps {
  posture: PostureType;
  size?: number;
}

/**
 * Dignified, minimalist Emerald & Gold geometric silhouette illustration
 * of each Salah posture on an ornate prayer mat (Sajjadah).
 */
export function SalahPostureSvg({ posture, size = 108 }: SalahPostureSvgProps) {
  const { colors } = useAppTheme();
  const body = colors.primary;
  const accent = colors.gold;
  const mat = colors.isDark ? '#14382D' : '#E6F2EE';
  const matLine = colors.gold;
  const bg = colors.isDark ? '#0B201A' : '#FBF6E8';

  const renderFigure = () => {
    switch (posture) {
      case 'standing':
      case 'qawmah':
        return (
          <G stroke={body} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <Circle cx={52} cy={22} r={7} fill={body} stroke="none" />
            {/* Torso */}
            <Path d="M44 33 C44 31 60 31 60 33 L62 60 L42 60 Z" fill={body} stroke="none" />
            {/* Arms straight at sides */}
            <Line x1={43} y1={35} x2={40} y2={58} strokeWidth={4.5} />
            <Line x1={61} y1={35} x2={64} y2={58} strokeWidth={4.5} />
            {/* Legs */}
            <Line x1={47} y1={60} x2={47} y2={88} strokeWidth={5} />
            <Line x1={57} y1={60} x2={57} y2={88} strokeWidth={5} />
            {/* Subtle upward arrow accent for Qawmah */}
            {posture === 'qawmah' ? (
              <Path d="M77 45 L77 27 M72 32 L77 26 L82 32" stroke={accent} strokeWidth={2.2} />
            ) : null}
          </G>
        );

      case 'takbir':
        return (
          <G stroke={body} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <Circle cx={52} cy={24} r={7} fill={body} stroke="none" />
            <Path d="M44 34 C44 32 60 32 60 34 L61 60 L43 60 Z" fill={body} stroke="none" />
            {/* Raised arms beside ears */}
            <Path d="M43 37 L34 33 L35 20" strokeWidth={4.5} />
            <Path d="M61 37 L70 33 L69 20" strokeWidth={4.5} />
            {/* Subtle gold palms glow */}
            <Circle cx={35} cy={18} r={2.5} fill={accent} stroke="none" />
            <Circle cx={69} cy={18} r={2.5} fill={accent} stroke="none" />
            {/* Legs */}
            <Line x1={47} y1={60} x2={47} y2={88} strokeWidth={5} />
            <Line x1={57} y1={60} x2={57} y2={88} strokeWidth={5} />
          </G>
        );

      case 'qiyam':
        return (
          <G stroke={body} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <Circle cx={52} cy={22} r={7} fill={body} stroke="none" />
            <Path d="M43 33 C43 31 61 31 61 33 L62 60 L42 60 Z" fill={body} stroke="none" />
            {/* Folded arms over front */}
            <Path d="M43 35 L38 48 L56 49" stroke={accent} strokeWidth={4} />
            <Path d="M61 35 L65 48 L48 48" stroke={bg} strokeWidth={1.6} />
            {/* Legs */}
            <Line x1={47} y1={60} x2={47} y2={88} strokeWidth={5} />
            <Line x1={57} y1={60} x2={57} y2={88} strokeWidth={5} />
          </G>
        );

      case 'ruku':
        return (
          <G stroke={body} strokeLinecap="round" strokeLinejoin="round" fill="none">
            {/* Side profile bowing right -> left (facing Qibla left) */}
            <Circle cx={28} cy={46} r={7} fill={body} stroke="none" />
            {/* Flat back */}
            <Line x1={35} y1={46} x2={69} y2={46} strokeWidth={10} />
            {/* Arm straight down to knee */}
            <Line x1={42} y1={50} x2={63} y2={68} strokeWidth={4.5} />
            <Circle cx={64} cy={69} r={2.6} fill={accent} stroke="none" />
            {/* Straight legs */}
            <Line x1={68} y1={49} x2={68} y2={88} strokeWidth={5.5} />
            {/* Level back guide line in gold */}
            <Line x1={26} y1={37} x2={72} y2={37} stroke={accent} strokeWidth={1.4} strokeDasharray="3 3" />
          </G>
        );

      case 'sujood':
        return (
          <G stroke={body} strokeLinecap="round" strokeLinejoin="round" fill="none">
            {/* Forehead touching mat */}
            <Circle cx={27} cy={79} r={6.5} fill={body} stroke="none" />
            {/* Arched back */}
            <Path d="M33 76 C45 64 56 54 68 58 L71 78" strokeWidth={9.5} />
            {/* Palms flat near head */}
            <Line x1={42} y1={72} x2={38} y2={84} strokeWidth={4} />
            <Line x1={32} y1={84} x2={41} y2={84} stroke={accent} strokeWidth={3} />
            {/* Knees & lower legs */}
            <Line x1={71} y1={81} x2={86} y2={83} strokeWidth={5.5} />
            {/* Feet vertical toes */}
            <Line x1={87} y1={83} x2={87} y2={76} strokeWidth={4} />
          </G>
        );

      case 'jalsa':
      case 'tashahhud':
        return (
          <G stroke={body} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <Circle cx={58} cy={36} r={7} fill={body} stroke="none" />
            {/* Upright torso */}
            <Path d="M53 46 L64 46 L66 74 L51 74 Z" fill={body} stroke="none" />
            {/* Folded legs kneeling on mat */}
            <Line x1={55} y1={77} x2={36} y2={82} strokeWidth={6} />
            <Line x1={36} y1={82} x2={72} y2={82} strokeWidth={5} />
            {/* Hand resting on thigh */}
            <Path d="M56 51 L48 66 L41 72" strokeWidth={4.2} />
            {/* Raised index finger for Tashahhud */}
            {posture === 'tashahhud' ? (
              <Line x1={39} y1={72} x2={33} y2={66} stroke={accent} strokeWidth={2.5} />
            ) : null}
          </G>
        );

      case 'salam_right':
      case 'salam_left':
        return (
          <G stroke={body} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <Circle cx={52} cy={36} r={7} fill={body} stroke="none" />
            <Path d="M44 46 L60 46 L63 75 L41 75 Z" fill={body} stroke="none" />
            <Line x1={34} y1={81} x2={70} y2={81} strokeWidth={6} />
            {/* Side turn arcs in gold */}
            <Path d="M65 36 Q74 36 78 30" stroke={accent} strokeWidth={2} />
            <Path d="M74 28 L79 29 L78 35" stroke={accent} strokeWidth={2} />
            <Path d="M39 36 Q30 36 26 30" stroke={accent} strokeWidth={1.6} opacity={0.55} />
          </G>
        );
    }
  };

  return (
    <View
      style={[
        styles.box,
        {
          width: size,
          height: size,
          backgroundColor: bg,
          borderColor: colors.goldBorder,
        },
      ]}>
      <Svg width={size} height={size} viewBox="0 0 104 104">
        {/* Decorative mihrab arch frame */}
        <Path
          d="M16 90 L16 32 Q52 8 88 32 L88 90"
          fill="none"
          stroke={colors.goldBorder}
          strokeWidth={1.2}
          opacity={0.75}
        />
        {/* Prayer mat */}
        <Rect x={14} y={87} width={76} height={7} rx={3.5} fill={mat} stroke={matLine} strokeWidth={1} />
        {renderFigure()}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
