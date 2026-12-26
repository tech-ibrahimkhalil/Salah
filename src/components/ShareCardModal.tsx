import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { IslamicPattern } from '@/src/components/IslamicPattern';
import { useAppTheme } from '@/src/context/ThemeContext';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

export interface ShareCardPayload {
  title: string;
  arabic: string;
  translationEn?: string;
  translationBn?: string;
  reference: string;
}

interface ShareCardModalProps {
  visible: boolean;
  payload: ShareCardPayload | null;
  onClose: () => void;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function downloadWebCardPng(payload: ShareCardPayload): void {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Emerald gradient background
  const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
  grad.addColorStop(0, '#0D4435');
  grad.addColorStop(0.55, '#072A20');
  grad.addColorStop(1, '#041A13');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1350);

  // Double gold border
  ctx.strokeStyle = '#E5C158';
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 48, 984, 1254);
  ctx.strokeStyle = 'rgba(229,193,88,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(66, 66, 948, 1218);

  // Title
  ctx.fillStyle = '#F2D67B';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(payload.title.toUpperCase(), 540, 160);

  // Arabic text
  ctx.fillStyle = '#FAF6EE';
  ctx.font = 'bold 54px serif';
  ctx.direction = 'rtl';
  const arLines = wrapCanvasText(ctx, payload.arabic, 860).slice(0, 6);
  let y = 340;
  for (const l of arLines) {
    ctx.fillText(l, 540, y);
    y += 92;
  }

  // English / Bangla meaning
  ctx.direction = 'ltr';
  y += 50;
  if (payload.translationEn) {
    ctx.fillStyle = 'rgba(250,246,238,0.92)';
    ctx.font = '32px sans-serif';
    for (const l of wrapCanvasText(ctx, payload.translationEn, 860).slice(0, 6)) {
      ctx.fillText(l, 540, y);
      y += 48;
    }
    y += 28;
  }
  if (payload.translationBn) {
    ctx.fillStyle = 'rgba(242,214,123,0.92)';
    ctx.font = '30px sans-serif';
    for (const l of wrapCanvasText(ctx, payload.translationBn, 860).slice(0, 5)) {
      ctx.fillText(l, 540, y);
      y += 46;
    }
    y += 24;
  }

  // Reference
  ctx.fillStyle = '#E5C158';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(`— ${payload.reference}`, 540, Math.min(1140, y + 30));

  // Watermark
  ctx.fillStyle = 'rgba(250,246,238,0.6)';
  ctx.font = '24px sans-serif';
  ctx.fillText('Salah • Call for Prayer, Call for Jannah', 540, 1230);

  const link = document.createElement('a');
  link.download = `salah-${payload.reference.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function ShareCardModal({ visible, payload, onClose }: ShareCardModalProps) {
  const { colors } = useAppTheme();
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!payload) return null;

  const formattedText = [
    payload.arabic,
    payload.translationEn,
    payload.translationBn,
    `— ${payload.reference}`,
    '',
    'Shared via Salah • Call for Prayer, Call for Jannah',
  ]
    .filter(Boolean)
    .join('\n\n');

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(formattedText);
      setFeedback('Copied to clipboard!');
      setTimeout(() => setFeedback(null), 1800);
    } catch {}
  };

  const handleShare = async () => {
    if (Platform.OS === 'web') {
      try {
        downloadWebCardPng(payload);
        setFeedback('Card image downloaded!');
        setTimeout(() => setFeedback(null), 2000);
      } catch {
        await handleCopy();
      }
      return;
    }
    try {
      await Share.share({ message: formattedText });
    } catch {}
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>
              Share Card
            </Text>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceElevated }]}>
              <Ionicons name="close" size={18} color={colors.text} />
            </Pressable>
          </View>

          {/* Emerald & Gold Quote Card Preview */}
          <LinearGradient
            colors={['#0D4435', '#06281F', '#041913']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.quoteCard}>
            <IslamicPattern color="#F2D67B" opacity={0.1} size={46} />
            <View style={styles.quoteInner}>
              <Text style={styles.quoteEyebrow}>{payload.title}</Text>
              <Text style={styles.quoteArabic} numberOfLines={6}>
                {payload.arabic}
              </Text>
              {payload.translationEn ? (
                <Text style={styles.quoteEn} numberOfLines={5}>
                  {payload.translationEn}
                </Text>
              ) : null}
              {payload.translationBn ? (
                <Text style={styles.quoteBn} numberOfLines={4}>
                  {payload.translationBn}
                </Text>
              ) : null}
              <Text style={styles.quoteRef}>— {payload.reference}</Text>
              <Text style={styles.watermark}>
                Salah • Call for Prayer, Call for Jannah
              </Text>
            </View>
          </LinearGradient>

          {feedback ? (
            <Text style={[styles.feedback, { color: colors.primary }]}>{feedback}</Text>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              onPress={handleShare}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}>
              <Ionicons
                name={Platform.OS === 'web' ? 'image-outline' : 'share-social-outline'}
                size={16}
                color="#F2D67B"
              />
              <Text style={styles.primaryBtnText}>
                {Platform.OS === 'web' ? 'Download Card PNG' : 'Share'}
              </Text>
            </Pressable>
            <Pressable
              onPress={handleCopy}
              style={[
                styles.secondaryBtn,
                { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder },
              ]}>
              <Ionicons name="copy-outline" size={16} color={colors.gold} />
              <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                Copy Text
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  sheet: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quoteCard: {
    borderRadius: Radii.xl,
    padding: 8,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#E5C158',
  },
  quoteInner: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(229, 193, 88, 0.42)',
    padding: 18,
    alignItems: 'center',
    gap: 10,
  },
  quoteEyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: '#F2D67B',
    textTransform: 'uppercase',
  },
  quoteArabic: {
    fontFamily: Fonts.arabicBold,
    fontSize: 22,
    lineHeight: 38,
    color: '#FAF6EE',
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  quoteEn: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: 'rgba(250, 246, 238, 0.9)',
    textAlign: 'center',
  },
  quoteBn: {
    fontFamily: Fonts.bangla,
    fontSize: 12,
    lineHeight: 19,
    color: '#F2D67B',
    textAlign: 'center',
  },
  quoteRef: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    color: '#E5C158',
    marginTop: 2,
  },
  watermark: {
    fontFamily: Fonts.medium,
    fontSize: 9,
    letterSpacing: 0.6,
    color: 'rgba(250, 246, 238, 0.55)',
    marginTop: 4,
  },
  feedback: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: Radii.pill,
  },
  primaryBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: '#FAF6EE',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
});
