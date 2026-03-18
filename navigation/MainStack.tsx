import React from 'react';
import { View, TouchableOpacity } from 'react-native';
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
  Chat: { chatId: string; title: string; avatarUrl?: string };
  Profile: undefined;
  Sessions: undefined;
};

const Stack = createNativeStackNavigator<MainStackParamList>();

export default function MainStack() {
  const { user } = useAuthStore();

  return (
    // View нужен чтобы баннер позиционировался поверх навигации
    <View style={{ flex: 1 }}>
      <Stack.Navigator
        screenOptions={{
        headerStyle: { backgroundColor: colors.bgCard },
        headerTintColor: colors.primary,
        headerTitleStyle: { fontWeight: '700', color: colors.textPrimary },
        contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen
          name="ChatsList"
          component={ChatsListScreen}
          options={({ navigation }) => ({
            title: 'Сообщения',
            headerRight: () => (
              <TouchableOpacity
                onPress={() => navigation.navigate('Profile')}
                style={{ marginRight: 4 }}
              >
                <Avatar uri={user?.avatar_url} name={user?.name} size={32} />
              </TouchableOpacity>
            ),
          })}
        />
        <Stack.Screen
          name="Chat"
          component={ChatScreen}
          options={({ route }) => ({ title: route.params.title })}
        />
        <Stack.Screen
          name="Profile"
          component={ProfileScreen}
          options={{ title: 'Профиль' }}
        />
        <Stack.Screen
          name="Sessions"
          component={SessionsScreen}
          options={{ title: 'Активные сеансы' }}
        />
      </Stack.Navigator>

      {/* In-app баннер поверх всего */}
      <InAppNotificationBanner />
    </View>
  );
}