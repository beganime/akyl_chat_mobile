// navigation/MainStack.tsx
import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ChatsListScreen from '../app/main/ChatsListScreen';
import ChatScreen from '../app/main/ChatScreen';
import ProfileScreen from '../app/main/ProfileScreen';
import SessionsScreen from '../app/main/SessionsScreen';
import AnnouncementsScreen from '../app/main/AnnouncementsScreen';
import SettingsScreen from '../app/main/SettingsScreen';
import InAppNotificationBanner from '../components/common/InAppNotificationBanner';
import { useAuthStore } from '../store/authStore';
import { useColors } from '../store/themeStore';
import Avatar from '../components/common/Avatar';
import BottomTabBar from '../components/navigation/BottomTabBar';

export type MainStackParamList = {
  Main: undefined;
  Chat: { chatId: string; title: string; avatarUrl?: string };
  Profile: undefined;
  Sessions: undefined;
  Settings: undefined;
  Announcements: undefined;
};

const Stack = createNativeStackNavigator<MainStackParamList>();

export default function MainStack() {
  const colors = useColors();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.headerTint,
          headerTitleStyle: { fontWeight: '700', color: colors.textPrimary },
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen
          name="Main"
          component={MainTabScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Chat"
          component={ChatScreen}
          options={({ route }) => ({
            title: route.params.title,
            headerBackTitle: '',
          })}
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
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ title: 'Настройки' }}
        />
        <Stack.Screen
          name="Announcements"
          component={AnnouncementsScreen}
          options={{ headerShown: false }}
        />
      </Stack.Navigator>

      <InAppNotificationBanner />
    </View>
  );
}

// Главный экран с нижним табом
import ChatsListScreenComponent from '../app/main/ChatsListScreen';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';

function MainTabScreen() {
  const [activeTab, setActiveTab] = React.useState<'chats' | 'announcements' | 'profile'>('chats');
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();

  const screens = {
    chats: <ChatsListScreenWithNav />,
    announcements: <AnnouncementsScreen />,
    profile: <ProfileScreen />,
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        {screens[activeTab]}
      </View>
      <BottomTabBar activeTab={activeTab} onTabChange={setActiveTab} />
    </View>
  );
}

function ChatsListScreenWithNav() {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  return <ChatsListScreenComponent navigation={navigation as any} route={{} as any} />;
}