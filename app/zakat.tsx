import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { IslamicPattern } from '@/src/components/IslamicPattern';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { useAppTheme } from '@/src/context/ThemeContext';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

type CurrencyKey = 'BDT' | 'USD' | 'SAR';
type NisabBasis = 'silver' | 'gold';
type WeightUnit = 'bhori' | 'gram';

const CURRENCY_META: Record<
  CurrencyKey,
  { symbol: string; label: string; goldPerGram: string; silverPerGram: string }
> = {
  BDT: { symbol: '৳', label: 'BDT ৳', goldPerGram: '11500', silverPerGram: '185' },
  USD: { symbol: '$', label: 'USD $', goldPerGram: '90', silverPerGram: '1.10' },
  SAR: { symbol: '﷼', label: 'SAR ﷼', goldPerGram: '335', silverPerGram: '4.10' },
};

// 1 Bhori (Tola) = 11.664 grams
const GRAMS_PER_BHORI = 11.664;
const NISAB_SILVER_GRAMS = 612.36; // 52.5 bhori
const NISAB_GOLD_GRAMS = 87.48; // 7.5 bhori

const BN_DIGIT_MAP: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

function parseNum(val: string): number {
  const normalized = val
    .replace(/[০-৯]/g, (d) => BN_DIGIT_MAP[d] ?? d)
    .replace(/,/g, '')
    .trim();
  const n = Number.parseFloat(normalized);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export default function ZakatScreen() {
  const { colors } = useAppTheme();
  const [currency, setCurrency] = useState<CurrencyKey>('BDT');
  const [nisabBasis, setNisabBasis] = useState<NisabBasis>('silver');
  const [unit, setUnit] = useState<WeightUnit>('bhori');

  const [goldPricePerGram, setGoldPricePerGram] = useState(CURRENCY_META.BDT.goldPerGram);
  const [silverPricePerGram, setSilverPricePerGram] = useState(CURRENCY_META.BDT.silverPerGram);

  const [cash, setCash] = useState('');
  const [goldWeight, setGoldWeight] = useState('');
  const [silverWeight, setSilverWeight] = useState('');
  const [investments, setInvestments] = useState('');
  const [debts, setDebts] = useState('');

  const handleCurrencyChange = (next: CurrencyKey) => {
    setCurrency(next);
    setGoldPricePerGram(CURRENCY_META[next].goldPerGram);
    setSilverPricePerGram(CURRENCY_META[next].silverPerGram);
  };

  const handleReset = () => {
    setCash('');
    setGoldWeight('');
    setSilverWeight('');
    setInvestments('');
    setDebts('');
  };

  const result = useMemo(() => {
    const gRate = parseNum(goldPricePerGram);
    const sRate = parseNum(silverPricePerGram);
    const mult = unit === 'bhori' ? GRAMS_PER_BHORI : 1;

    const goldValue = parseNum(goldWeight) * mult * gRate;
    const silverValue = parseNum(silverWeight) * mult * sRate;
    const totalAssets = parseNum(cash) + goldValue + silverValue + parseNum(investments);
    const totalDebts = parseNum(debts);
    const netWealth = Math.max(0, totalAssets - totalDebts);

    const nisabThreshold =
      nisabBasis === 'silver'
        ? NISAB_SILVER_GRAMS * sRate
        : NISAB_GOLD_GRAMS * gRate;

    const isDue = nisabThreshold > 0 && netWealth >= nisabThreshold;
    const zakatPayable = isDue ? netWealth * 0.025 : 0;

    return {
      totalAssets,
      netWealth,
      nisabThreshold,
      isDue,
      zakatPayable,
      symbol: CURRENCY_META[currency].symbol,
    };
  }, [cash, goldWeight, silverWeight, investments, debts, goldPricePerGram, silverPricePerGram, unit, nisabBasis, currency]);

  const fmt = (n: number) =>
    `${result.symbol}${n.toLocaleString(undefined, {
      maximumFractionDigits: currency === 'BDT' ? 0 : 2,
    })}`;

  return (
    <ScreenContainer includeBottom style={{ backgroundColor: colors.background }}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.surfaceElevated }]}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Zakat Calculator
          </Text>
          <Text style={[styles.headerSub, { color: colors.textMuted }]}>
            2.5% annual obligation • BDT, USD & SAR
          </Text>
        </View>
        <Pressable
          onPress={handleReset}
          style={[styles.resetPill, { backgroundColor: colors.surfaceElevated }]}>
          <Text style={[styles.resetText, { color: colors.textSecondary }]}>Reset</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
        {/* Result Summary Hero */}
        <LinearGradient
          colors={colors.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}>
          <IslamicPattern color="#F2D67B" opacity={0.1} size={50} />
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: result.isDue
                  ? '#E5C158'
                  : 'rgba(255,255,255,0.16)',
              },
            ]}>
            <Text
              style={[
                styles.statusPillText,
                { color: result.isDue ? '#043528' : '#FAF6EE' },
              ]}>
              {result.nisabThreshold <= 0
                ? 'ENTER GOLD/SILVER RATE'
                : result.isDue
                ? 'ZAKAT DUE (2.5%)'
                : 'BELOW NISAB THRESHOLD'}
            </Text>
          </View>

          <Text style={styles.zakatAmount}>{fmt(result.zakatPayable)}</Text>

          <View style={styles.heroStats}>
            <View style={styles.heroStatItem}>
              <Text style={styles.heroStatLbl}>Net Wealth</Text>
              <Text style={styles.heroStatVal}>{fmt(result.netWealth)}</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroStatItem}>
              <Text style={styles.heroStatLbl}>
                Nisab ({nisabBasis === 'silver' ? 'Silver' : 'Gold'})
              </Text>
              <Text style={styles.heroStatVal}>{fmt(result.nisabThreshold)}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Currency, Nisab & Weight Unit */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <Text style={[styles.sectionLbl, { color: colors.textMuted }]}>CURRENCY</Text>
          <View style={[styles.seg, { backgroundColor: colors.surfaceElevated }]}>
            {(['BDT', 'USD', 'SAR'] as CurrencyKey[]).map((c) => {
              const active = currency === c;
              return (
                <Pressable
                  key={c}
                  onPress={() => handleCurrencyChange(c)}
                  style={[styles.segBtn, active && { backgroundColor: colors.primary }]}>
                  <Text
                    style={{
                      fontFamily: Fonts.semiBold,
                      fontSize: 12,
                      color: active ? '#FAF6EE' : colors.textSecondary,
                    }}>
                    {CURRENCY_META[c].label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.sectionLbl, { color: colors.textMuted, marginTop: 6 }]}>
            NISAB BASIS
          </Text>
          <View style={[styles.seg, { backgroundColor: colors.surfaceElevated }]}>
            <Pressable
              onPress={() => setNisabBasis('silver')}
              style={[
                styles.segBtn,
                nisabBasis === 'silver' && { backgroundColor: colors.primary },
              ]}>
              <Text
                style={{
                  fontFamily: Fonts.semiBold,
                  fontSize: 11,
                  color: nisabBasis === 'silver' ? '#FAF6EE' : colors.textSecondary,
                }}>
                Silver (52.5 Bhori)
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setNisabBasis('gold')}
              style={[
                styles.segBtn,
                nisabBasis === 'gold' && { backgroundColor: colors.primary },
              ]}>
              <Text
                style={{
                  fontFamily: Fonts.semiBold,
                  fontSize: 11,
                  color: nisabBasis === 'gold' ? '#FAF6EE' : colors.textSecondary,
                }}>
                Gold (7.5 Bhori)
              </Text>
            </Pressable>
          </View>

          <View style={styles.rateRow}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                Gold / gram ({result.symbol})
              </Text>
              <TextInput
                value={goldPricePerGram}
                onChangeText={setGoldPricePerGram}
                keyboardType="decimal-pad"
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                Silver / gram ({result.symbol})
              </Text>
              <TextInput
                value={silverPricePerGram}
                onChangeText={setSilverPricePerGram}
                keyboardType="decimal-pad"
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Assets & Liabilities */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View style={styles.assetsHeader}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              Assets & Debts
            </Text>
            <View style={[styles.miniSeg, { backgroundColor: colors.surfaceElevated }]}>
              {(['bhori', 'gram'] as WeightUnit[]).map((u) => {
                const active = unit === u;
                return (
                  <Pressable
                    key={u}
                    onPress={() => setUnit(u)}
                    style={[
                      styles.miniSegBtn,
                      active && { backgroundColor: colors.gold },
                    ]}>
                    <Text
                      style={{
                        fontFamily: Fonts.bold,
                        fontSize: 10,
                        color: active ? '#043528' : colors.textSecondary,
                        textTransform: 'capitalize',
                      }}>
                      {u}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {[
            { label: `Cash & Bank Balance (${result.symbol})`, value: cash, set: setCash, placeholder: 'e.g. 150000' },
            { label: `Gold Weight (${unit})`, value: goldWeight, set: setGoldWeight, placeholder: 'e.g. 2.5' },
            { label: `Silver Weight (${unit})`, value: silverWeight, set: setSilverWeight, placeholder: 'e.g. 0' },
            { label: `Business / Investments (${result.symbol})`, value: investments, set: setInvestments, placeholder: 'e.g. 50000' },
            { label: `Immediate Debts to Deduct (${result.symbol})`, value: debts, set: setDebts, placeholder: 'e.g. 10000' },
          ].map((field) => (
            <View key={field.label} style={styles.fieldRow}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                {field.label}
              </Text>
              <TextInput
                value={field.value}
                onChangeText={field.set}
                placeholder={field.placeholder}
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </View>
          ))}
        </View>

        <Text style={[styles.note, { color: colors.textMuted }]}>
          Note: Default gold & silver rates are estimates. Update them with today’s local
          market price for exact calculation. Zakat applies when net zakatable wealth
          remains above Nisab for one lunar year (Hawl).
        </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
    borderBottomWidth: 1,
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  headerSub: {
    fontFamily: Fonts.regular,
    fontSize: 11,
  },
  resetPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  resetText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
  },
  scroll: {
    padding: Spacing.lg,
    gap: 14,
    paddingBottom: 32,
  },
  hero: {
    borderRadius: 22,
    padding: Spacing.lg,
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(229, 193, 88, 0.38)',
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  statusPillText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1,
  },
  zakatAmount: {
    fontFamily: Fonts.bold,
    fontSize: 36,
    color: '#FAF6EE',
    marginTop: 8,
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(242, 214, 123, 0.22)',
  },
  heroStatItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  heroDivider: {
    width: 1,
    height: 36,
    backgroundColor: 'rgba(242, 214, 123, 0.25)',
  },
  heroStatLbl: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    color: 'rgba(250, 246, 238, 0.78)',
  },
  heroStatVal: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: '#F2D67B',
  },
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 10,
  },
  sectionLbl: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.1,
  },
  cardTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
  },
  seg: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: Radii.md,
    gap: 3,
  },
  segBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: Radii.sm,
  },
  miniSeg: {
    flexDirection: 'row',
    padding: 2,
    borderRadius: Radii.pill,
    gap: 2,
  },
  miniSegBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  rateRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  assetsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldRow: {
    gap: 4,
  },
  inputLabel: {
    fontFamily: Fonts.medium,
    fontSize: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontFamily: Fonts.semiBold,
    fontSize: 14,
  },
  note: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
  },
});
