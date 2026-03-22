// app/main/AnnouncementsScreen.tsx
import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../../store/themeStore';
import { MegaphoneIcon } from '../../components/common/Icons';
import Svg, { Path, Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

const IS_WEB = Platform.OS === 'web';

function BackgroundOrbs({ colors }: { colors: any }) {
  return (
    <Svg style={StyleSheet.absoluteFillObject} viewBox="0 0 400 700">
      <Defs>
        <RadialGradient id="orb1" cx="70%" cy="20%" r="40%">
          <Stop offset="0%" stopColor={colors.primary} stopOpacity="0.15"/>
          <Stop offset="100%" stopColor={colors.primary} stopOpacity="0"/>
        </RadialGradient>
        <RadialGradient id="orb2" cx="20%" cy="75%" r="35%">
          <Stop offset="0%" stopColor={colors.accent || colors.primaryLight} stopOpacity="0.10"/>
          <Stop offset="100%" stopColor={colors.accent || colors.primaryLight} stopOpacity="0"/>
        </RadialGradient>
      </Defs>
      <Circle cx="280" cy="140" r="160" fill="url(#orb1)"/>
      <Circle cx="80" cy="525" r="140" fill="url(#orb2)"/>
    </Svg>
  );
}

const FEATURES = [
  { title: 'Работа и фриланс', subtitle: 'Вакансии, резюме и проекты' },
  { title: 'Учебные материалы', subtitle: 'Конспекты, книги, курсы' },
  { title: 'События', subtitle: 'Мероприятия и встречи' },
  { title: 'Поиск по категориям', subtitle: 'Фильтры и теги' },
];

export default function AnnouncementsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: !IS_WEB }),
      Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 10, useNativeDriver: !IS_WEB }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 1800, useNativeDriver: !IS_WEB }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1800, useNativeDriver: !IS_WEB }),
      ])
    ).start();
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <BackgroundOrbs colors={colors} />

      {/* Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.headerBg,
            borderBottomColor: colors.border,
            paddingTop: insets.top + 8,
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Объявления</Text>
      </View>

      {/* Content */}
      <Animated.View
        style={[
          styles.content,
          { opacity: fadeAnim, transform: [{ translateY: IS_WEB ? 0 : slideAnim }] },
        ]}
      >
        {/* Icon */}
        <Animated.View
          style={[
            styles.iconWrap,
            {
              backgroundColor: colors.primarySubtle,
              borderColor: colors.primary + '30',
              transform: [{ scale: pulseAnim }],
            },
          ]}
        >
          <MegaphoneIcon size={44} color={colors.primary} strokeWidth={1.6} />
        </Animated.View>

        {/* Badge */}
        <View style={[styles.badge, { backgroundColor: colors.primary }]}>
          <Text style={styles.badgeText}>СКОРО</Text>
        </View>

        <Text style={[styles.title, { color: colors.textPrimary }]}>
          Доска объявлений
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Здесь появятся объявления: работа, учёба, услуги и многое другое.
        </Text>

        {/* Feature list */}
        <View style={styles.featureGrid}>
          {FEATURES.map((f, i) => (
            <View
              key={i}
              style={[
                styles.featureCard,
                {
                  backgroundColor: colors.bgCard,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={[styles.featureDot, { backgroundColor: colors.primary }]} />
              <View style={styles.featureText}>
                <Text style={[styles.featureTitle, { color: colors.textPrimary }]}>{f.title}</Text>
                <Text style={[styles.featureSub, { color: colors.textMuted }]}>{f.subtitle}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Timeline indicator */}
        <View style={[styles.timelineWrap, { borderColor: colors.border }]}>
          <View style={[styles.timelineDot, { backgroundColor: colors.primary }]} />
          <Text style={[styles.timelineText, { color: colors.textMuted }]}>
            Функция в разработке — появится в ближайшем обновлении
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingBottom: 40,
    gap: 16,
  },
  iconWrap: {
    width: 96,
    height: 96,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    marginBottom: 4,
  },
  badge: {
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
  },
  title: { fontSize: 26, fontWeight: '800', textAlign: 'center', letterSpacing: -0.5 },
  subtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22, maxWidth: 280 },
  featureGrid: { width: '100%', gap: 10, marginTop: 4 },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  featureDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  featureText: { flex: 1 },
  featureTitle: { fontSize: 14, fontWeight: '600', marginBottom: 2 },
  featureSub: { fontSize: 12 },
  timelineWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    width: '100%',
    marginTop: 4,
  },
  timelineDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  timelineText: { fontSize: 13, flex: 1, lineHeight: 18 },
});