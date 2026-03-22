// app/main/AnnouncementsScreen.tsx
import React from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { useColors } from '../../store/themeStore';

export default function AnnouncementsScreen() {
  const colors = useColors();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Шапка */}
      <View style={[styles.header, { backgroundColor: colors.headerBg, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Объявления</Text>
      </View>

      {/* Контент */}
      <View style={styles.content}>
        {/* Иконка */}
        <View style={[styles.iconWrap, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={styles.iconEmoji}>📋</Text>
        </View>

        {/* Бейдж */}
        <View style={[styles.badge, { backgroundColor: colors.primary }]}>
          <Text style={styles.badgeText}>СКОРО</Text>
        </View>

        <Text style={[styles.title, { color: colors.textPrimary }]}>
          Доска объявлений
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Здесь появятся объявления от пользователей: работа, учёба, услуги и многое другое.
        </Text>

        {/* Фичи */}
        <View style={styles.featureList}>
          {[
            { icon: '💼', text: 'Поиск работы и фриланса' },
            { icon: '📚', text: 'Учебные материалы' },
            { icon: '🎉', text: 'События и мероприятия' },
            { icon: '🔍', text: 'Поиск по категориям' },
          ].map((f, i) => (
            <View key={i} style={[styles.featureItem, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={styles.featureIcon}>{f.icon}</Text>
              <Text style={[styles.featureText, { color: colors.textSecondary }]}>{f.text}</Text>
            </View>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', letterSpacing: 0.3 },
  content: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 32, paddingBottom: 40,
  },
  iconWrap: {
    width: 96, height: 96, borderRadius: 28,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 20, borderWidth: 1,
  },
  iconEmoji: { fontSize: 44 },
  badge: {
    paddingHorizontal: 16, paddingVertical: 6,
    borderRadius: 20, marginBottom: 16,
  },
  badgeText: { color: '#fff', fontSize: 13, fontWeight: '800', letterSpacing: 1.5 },
  title: { fontSize: 26, fontWeight: '800', textAlign: 'center', marginBottom: 12, letterSpacing: 0.3 },
  subtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 32 },
  featureList: { width: '100%', gap: 10 },
  featureItem: {
    flexDirection: 'row', alignItems: 'center',
    padding: 14, borderRadius: 14, borderWidth: 1,
  },
  featureIcon: { fontSize: 20, marginRight: 12 },
  featureText: { fontSize: 15, fontWeight: '500' },
});