import { FontAwesome6, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { IslamicPattern } from '@/src/components/IslamicPattern';
import { useAppTheme } from '@/src/context/ThemeContext';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

interface SocialItem {
  key: string;
  label: string;
  url: string;
  color: string;
  adaptiveColor?: boolean;
  family: 'fa6' | 'mci';
  icon: string;
}

const SOCIAL_LINKS: SocialItem[] = [
  {
    key: 'youtube',
    label: 'YouTube',
    url: 'https://www.youtube.com/@AutomationInsiderX',
    color: '#FF2A2A',
    family: 'fa6',
    icon: 'youtube',
  },
  {
    key: 'linkedin',
    label: 'LinkedIn',
    url: 'https://www.linkedin.com/in/ibrahim-khalil-tech/',
    color: '#0A66C2',
    family: 'fa6',
    icon: 'linkedin',
  },
  {
    key: 'github',
    label: 'GitHub',
    url: 'https://github.com/tech-ibrahimkhalil',
    color: '#181717',
    adaptiveColor: true,
    family: 'fa6',
    icon: 'github',
  },
  {
    key: 'gmail',
    label: 'Gmail',
    url: 'mailto:tech.ibrahimkhalil@gmail.com',
    color: '#EA4335',
    family: 'mci',
    icon: 'gmail',
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    url: 'https://wa.me/8801741412002',
    color: '#25D366',
    family: 'fa6',
    icon: 'whatsapp',
  },
  {
    key: 'telegram',
    label: 'Telegram',
    url: 'https://t.me/superengineer',
    color: '#26A5E4',
    family: 'fa6',
    icon: 'telegram',
  },
  {
    key: 'x',
    label: 'X',
    url: 'https://x.com/ibrahim_kha_lil',
    color: '#14171A',
    adaptiveColor: true,
    family: 'fa6',
    icon: 'x-twitter',
  },
  {
    key: 'facebook',
    label: 'Facebook',
    url: 'https://www.facebook.com/ibrahimkhalil.tech',
    color: '#1877F2',
    family: 'fa6',
    icon: 'facebook',
  },
  {
    key: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/ibrahim_khalil_tech/',
    color: '#E4405F',
    family: 'fa6',
    icon: 'instagram',
  },
  {
    key: 'blog',
    label: 'Blog',
    url: 'https://super-engineers.blogspot.com/',
    color: '#F57D00',
    family: 'fa6',
    icon: 'blogger-b',
  },
];

export function DeveloperCard() {
  const { colors } = useAppTheme();

  const handleOpen = (url: string) => {
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.surface, borderColor: colors.goldBorder },
      ]}>
      {/* Top Developer Identity Banner */}
      <LinearGradient
        colors={colors.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.profileBanner}>
        <IslamicPattern color="#F2D67B" opacity={0.1} size={46} />
        <View style={styles.avatarFrame}>
          <Image
            source={require('../../assets/images/developer.jpg')}
            style={styles.avatar}
            resizeMode="cover"
          />
        </View>
        <View style={styles.identity}>
          <Text style={styles.eyebrow}>DEVELOPED BY</Text>
          <Text style={styles.name}>Engr Ibrahim Khalil</Text>
          <Text style={styles.tagline}>Think Beyond Limits</Text>
        </View>
      </LinearGradient>

      {/* 2-Column Social Links Grid */}
      <View style={styles.grid}>
        {SOCIAL_LINKS.map((item) => {
          const iconColor = item.adaptiveColor ? colors.text : item.color;
          return (
            <Pressable
              key={item.key}
              onPress={() => handleOpen(item.url)}
              accessibilityRole="link"
              accessibilityLabel={`Open ${item.label}`}
              style={({ pressed }) => [
                styles.linkBtn,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
                pressed && { opacity: 0.78, transform: [{ scale: 0.98 }] },
              ]}>
              <View style={[styles.iconWrap, { backgroundColor: colors.surface }]}>
                {item.family === 'fa6' ? (
                  <FontAwesome6
                    name={item.icon as React.ComponentProps<typeof FontAwesome6>['name']}
                    size={16}
                    color={iconColor}
                  />
                ) : (
                  <MaterialCommunityIcons
                    name={item.icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']}
                    size={18}
                    color={iconColor}
                  />
                )}
              </View>
              <Text style={[styles.linkLabel, { color: colors.text }]} numberOfLines={1}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Free Personal Use License Notice */}
      <View
        style={[
          styles.licenseBox,
          { backgroundColor: colors.surfaceElevated, borderColor: colors.goldBorder },
        ]}>
        <View style={styles.licenseHeader}>
          <Ionicons name="document-text-outline" size={16} color={colors.gold} />
          <Text style={[styles.licenseTitle, { color: colors.text }]}>
            Free Personal Use License
          </Text>
        </View>
        <Text style={[styles.licenseBody, { color: colors.textSecondary }]}>
          This app is completely free for personal & non-commercial use. Not for sale or
          commercial use — contact the developer for commercial licensing.
        </Text>
        <Pressable
          onPress={() =>
            handleOpen(
              'mailto:tech.ibrahimkhalil@gmail.com?subject=Salah%20Commercial%20License%20Inquiry'
            )
          }
          accessibilityRole="link"
          accessibilityLabel="Contact developer for commercial license"
          style={({ pressed }) => [
            styles.licenseBtn,
            { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder },
            pressed && { opacity: 0.78 },
          ]}>
          <Ionicons name="mail-outline" size={13} color={colors.gold} />
          <Text style={[styles.licenseBtnText, { color: colors.text }]}>
            Contact for Commercial Use
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  profileBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radii.lg,
    padding: 14,
    gap: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(229, 193, 88, 0.35)',
  },
  avatarFrame: {
    width: 74,
    height: 74,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E5C158',
    overflow: 'hidden',
    backgroundColor: '#0B1612',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  identity: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: '#F2D67B',
  },
  name: {
    fontFamily: Fonts.bold,
    fontSize: 19,
    color: '#FAF6EE',
  },
  tagline: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: 'rgba(250, 246, 238, 0.78)',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  linkBtn: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    flex: 1,
  },
  licenseBox: {
    borderRadius: Radii.md,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  licenseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  licenseTitle: {
    fontFamily: Fonts.bold,
    fontSize: 12,
  },
  licenseBody: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    lineHeight: 16,
  },
  licenseBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  licenseBtnText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
  },
});
