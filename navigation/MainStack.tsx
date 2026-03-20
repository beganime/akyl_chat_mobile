import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ChatsListScreen from '../app/main/ChatsListScreen';
import ChatScreen from '../app/main/ChatScreen';
import ProfileScreen from '../app/main/ProfileScreen';
import SessionsScreen from '../app/main/SessionsScreen';
import InAppNotificationBanner from '../components/common/InAppNotificationBanner';
import { useAuthStore } from '../store/authStore';
import Avatar from '../components/common/Avatar';
import { colors } from '../constants/theme';

export type MainStackParamList = {
  ChatsList: undefined;
  Chat: { chatId: string; title: string; avatarUrl?: string; isOnline?: boolean };
  Profile: undefined;
  Sessions: undefined;
};

const Stack = createNativeStackNavigator<MainStackParamList>();

function ChatHeaderTitle({
  title, avatarUrl, isOnline,
}: { title: string; avatarUrl?: string; isOnline?: boolean }) {
  return (
    <View style={h.titleWrap}>
      <Avatar uri={avatarUrl} name={title} size={34} showOnline isOnline={isOnline} />
      <View style={h.titleInfo}>
        <Text style={h.titleText} numberOfLines={1}>{title}</Text>
        <Text style={[h.statusText, { color: isOnline ? colors.online : colors.textMuted }]}>
          {isOnline ? 'в сети' : 'не в сети'}
        </Text>
      </View>
    </View>
  );
}

const h = StyleSheet.create({
  titleWrap: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  titleInfo: { flex: 1 },
  titleText: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.2 },
  statusText: { fontSize: 12 },
});

export default function MainStack() {
  const { user } = useAuthStore();

  return (
    <View style={{ flex: 1 }}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.bgCardSolid },
          headerTintColor: colors.primary,
          headerTitleStyle: { fontWeight: '700', color: colors.textPrimary },
          contentStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen
          name="ChatsList"
          component={ChatsListScreen}
          options={({ navigation }) => ({
            title: 'Сообщения',
            headerTitleStyle: {
              fontWeight: '800', color: colors.textPrimary, fontSize: 22,
            },
            headerRight: () => (
              <TouchableOpacity
                onPress={() => navigation.navigate('Profile')}
                activeOpacity={0.7}
                style={{ marginRight: 4 }}
              >
                <Avatar uri={user?.avatar_url} name={user?.name} size={34} showOnline isOnline />
              </TouchableOpacity>
            ),
          })}
        />
        <Stack.Screen
          name="Chat"
          component={ChatScreen}
          options={({ route }) => ({
            headerTitle: () => (
              <ChatHeaderTitle
                title={route.params.title}
                avatarUrl={route.params.avatarUrl}
                isOnline={route.params.isOnline}
              />
            ),
            headerBackTitleVisible: false,
          })}
        />
        <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Профиль' }} />
        <Stack.Screen name="Sessions" component={SessionsScreen} options={{ title: 'Активные сеансы' }} />
      </Stack.Navigator>
      <InAppNotificationBanner />
    </View>
  );
}