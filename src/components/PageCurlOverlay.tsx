import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

export interface PageCurlOverlayProps {
  width: number;
  height: number;
  /** 0 = flat open, 1 = fully curled across to the opposite edge */
  progress: number;
  isDark: boolean;
  /**
   * 'rtl': peeling right-to-left (right corner curls leftward, shadow casts right).
   * 'ltr': peeling left-to-right (left corner curls rightward, shadow casts left).
   */
  direction?: 'rtl' | 'ltr';
}

/**
 * Lightweight SVG overlay that draws a realistic tapered paper corner-curl cone
 * (wider at the bottom corner, tapering upward along the crease) with cylindrical
 * shading, curled bottom lip, crease shadow, and soft drop shadow cast onto the
 * revealed page underneath.
 */
export function PageCurlOverlay({
  width,
  height,
  progress,
  isDark,
  direction = 'rtl',
}: PageCurlOverlayProps) {
  if (width <= 0 || height <= 0 || progress <= 0.002 || progress >= 0.998) {
    return null;
  }

  const isLtr = direction === 'ltr';
  const mx = (x: number) => (isLtr ? width - x : x);

  const t = Math.max(0, Math.min(1, progress));
  // Exact vertical seam where the clipped top page ends and the revealed page starts (in RTL frame)
  const clipX = width * (1 - t);

  // Smooth bell curve so curl swells gracefully mid-turn and lays flat at both edges
  const curlPeak = Math.sin(t * Math.PI);

  // Tapered cone dimensions — guaranteed leftEdge(y) <= clipX <= rightEdge(y) for all y in [0, height]
  const coneBottomW = Math.min(width * 0.34, 130) * curlPeak;
  const rightMarginTop = Math.min(width * 0.025, 7) * curlPeak;
  const rightMarginBot = Math.min(width * 0.035, 10) * curlPeak;
  const bottomLift = Math.min(height * 0.045, 28) * curlPeak;
  const shadowSpan = Math.min(width * 0.19, 76) * curlPeak;

  // All left-edge control points stay <= clipX; all right-edge control points stay >= clipX
  const topLeftX = Math.max(0, clipX - Math.min(width * 0.02, 5) * curlPeak);
  const botLeftX = Math.max(0, clipX - coneBottomW);
  const topRightX = Math.min(width, clipX + rightMarginTop);
  const botRightX = Math.min(width, clipX + rightMarginBot);

  const midLeftCtrlX = Math.max(0, clipX - coneBottomW * 0.34);
  const midLeftCtrlY = height * 0.58;
  const tipBottomLeftY = height - bottomLift;

  // Smoothly land the curved bottom lip at y = height strictly left of clipX so zero sliver leaks underneath
  const lipCtrlX = botLeftX + coneBottomW * 0.28;
  const lipCtrlY = height;
  const botLipJoinX = Math.max(
    botLeftX,
    Math.min(Math.max(0, clipX - 1), botLeftX + coneBottomW * 0.52)
  );

  // Subtle right spine curve staying strictly >= clipX at every height
  const rightCtrlX = Math.min(
    width,
    clipX + (rightMarginTop + rightMarginBot) * 0.52
  );
  const rightCtrlY = height * 0.5;

  // 1. Curled paper underside cone path (100% covers vertical seam clipX from y=0 to y=height)
  const conePath = [
    `M ${mx(topLeftX).toFixed(1)} 0`,
    `Q ${mx(midLeftCtrlX).toFixed(1)} ${midLeftCtrlY.toFixed(1)} ${mx(botLeftX).toFixed(1)} ${tipBottomLeftY.toFixed(1)}`,
    `Q ${mx(lipCtrlX).toFixed(1)} ${lipCtrlY.toFixed(1)} ${mx(botLipJoinX).toFixed(1)} ${height.toFixed(1)}`,
    `L ${mx(botRightX).toFixed(1)} ${height.toFixed(1)}`,
    `Q ${mx(rightCtrlX).toFixed(1)} ${rightCtrlY.toFixed(1)} ${mx(topRightX).toFixed(1)} 0`,
    'Z',
  ].join(' ');

  // 2. Outer drop shadow cast onto the revealed page underneath
  const dropPath = [
    `M ${mx(topRightX).toFixed(1)} 0`,
    `L ${mx(Math.min(width + 20, topRightX + shadowSpan * 0.65)).toFixed(1)} 0`,
    `L ${mx(Math.min(width + 20, botRightX + shadowSpan)).toFixed(1)} ${height.toFixed(1)}`,
    `L ${mx(botRightX).toFixed(1)} ${height.toFixed(1)}`,
    `Q ${mx(rightCtrlX).toFixed(1)} ${rightCtrlY.toFixed(1)} ${mx(topRightX).toFixed(1)} 0`,
    'Z',
  ].join(' ');

  // 3. Soft inner crease shadow strictly on the front page beside the rolled edge
  const creaseW = Math.min(width * 0.09, 36) * curlPeak;
  const creasePath = [
    `M ${mx(Math.max(0, topLeftX - creaseW * 0.65)).toFixed(1)} 0`,
    `L ${mx(topLeftX).toFixed(1)} 0`,
    `Q ${mx(midLeftCtrlX).toFixed(1)} ${midLeftCtrlY.toFixed(1)} ${mx(botLeftX).toFixed(1)} ${tipBottomLeftY.toFixed(1)}`,
    `L ${mx(Math.max(0, botLeftX - creaseW)).toFixed(1)} ${tipBottomLeftY.toFixed(1)}`,
    'Z',
  ].join(' ');

  // 4. Curved lip highlight rim along the folded edge
  const lipEdgePath = `M ${mx(topLeftX).toFixed(1)} 0 Q ${mx(midLeftCtrlX).toFixed(1)} ${midLeftCtrlY.toFixed(1)} ${mx(botLeftX).toFixed(1)} ${tipBottomLeftY.toFixed(1)} Q ${mx(lipCtrlX).toFixed(1)} ${lipCtrlY.toFixed(1)} ${mx(botLipJoinX).toFixed(1)} ${height.toFixed(1)}`;

  const gradX1 = isLtr ? '100%' : '0%';
  const gradX2 = isLtr ? '0%' : '100%';

  return (
    <Svg
      width={width}
      height={height}
      style={StyleSheet.absoluteFill}
      pointerEvents="none">
      <Defs>
        <SvgLinearGradient
          id="curlDropShadow"
          x1={gradX1}
          y1="0%"
          x2={gradX2}
          y2="0%">
          <Stop offset="0%" stopColor="#000000" stopOpacity={isDark ? 0.56 : 0.34} />
          <Stop offset="45%" stopColor="#000000" stopOpacity={isDark ? 0.24 : 0.14} />
          <Stop offset="100%" stopColor="#000000" stopOpacity={0} />
        </SvgLinearGradient>

        <SvgLinearGradient
          id="curlCreaseShadow"
          x1={gradX1}
          y1="0%"
          x2={gradX2}
          y2="0%">
          <Stop offset="0%" stopColor="#000000" stopOpacity={0} />
          <Stop offset="100%" stopColor="#000000" stopOpacity={isDark ? 0.28 : 0.16} />
        </SvgLinearGradient>

        <SvgLinearGradient
          id="curlConePaper"
          x1={gradX1}
          y1="0%"
          x2={gradX2}
          y2="0%">
          <Stop offset="0%" stopColor={isDark ? '#0A221B' : '#DED6C1'} />
          <Stop offset="25%" stopColor={isDark ? '#173F33' : '#F6F0E0'} />
          <Stop offset="50%" stopColor={isDark ? '#266150' : '#FFFFFF'} />
          <Stop offset="78%" stopColor={isDark ? '#0E2B23' : '#DDD3BC'} />
          <Stop offset="100%" stopColor={isDark ? '#05130F' : '#B6AB94'} />
        </SvgLinearGradient>
      </Defs>

      {/* Layer 1: Cast drop shadow on revealed page */}
      <Path d={dropPath} fill="url(#curlDropShadow)" />

      {/* Layer 2: Soft crease shadow on front page */}
      <Path d={creasePath} fill="url(#curlCreaseShadow)" />

      {/* Layer 3: Tapered curled paper underside cone */}
      <Path d={conePath} fill="url(#curlConePaper)" />

      {/* Layer 4: Subtle rim highlight along rolled paper edge */}
      <Path
        d={lipEdgePath}
        fill="none"
        stroke={isDark ? 'rgba(242,214,123,0.28)' : 'rgba(130,118,96,0.35)'}
        strokeWidth={1.1}
      />
    </Svg>
  );
}
