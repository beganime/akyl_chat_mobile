// navigation/MainStack.tsx
import React from 'react';
import { View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import ChatsListScreen from '../app/main/ChatsListScreen';
import ChatScreen from '../app/main/ChatScreen';
import ProfileScreen from '../app/main/ProfileScreen';
import SessionsScreen from '../app/main/SessionsScreen';
import AnnouncementsScreen from '../app/main/AnnouncementsScreen';
import SettingsScreen from '../app/main/SettingsScreen';
import CreateGroupScreen from '../app/main/CreateGroupScreen';
import GroupInfoScreen from '../app/main/GroupInfoScreen';
import InAppNotificationBanner from '../components/common/InAppNotificationBanner';
import BottomTabBar from '../components/navigation/BottomTabBar';
import { useColors } from '../store/themeStore';

export type MainStackParamList = {
  Main: undefined;
  Chat: { chatId: string; title: string; avatarUrl?: string };
  Profile: undefined;
  Sessions: undefined;
  Settings: undefined;
  Announcements: undefined;
  CreateGroup: undefined;
  GroupInfo: { chatId: string };
};

const Stack = createNativeStackNavigator<MainStackParamList>();

function MainTabScreen() {
  const [activeTab, setActiveTab] = React.useState<'chats' | 'announcements' | 'profile'>('chats');

  const screens = {
    chats: <ChatsListScreenWithNav />,
    announcements: <AnnouncementsScreen />,
    profile: <ProfileScreen />,
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>{screens[activeTab]}</View>
      <BottomTabBar activeTab={activeTab} onTabChange={setActiveTab} />
    </View>
  );
}

function ChatsListScreenWithNav() {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  return <ChatsListScreen navigation={navigation as any} route={{} as any} />;
}

export default function MainStack() {
  const colors = useColors();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.primary,
          headerTitleStyle: { fontWeight: '700', color: colors.textPrimary, fontSize: 17 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="Main" component={MainTabScreen} options={{ headerShown: false }} />

        <Stack.Screen
          name="Chat"
          component={ChatScreen}
          options={{ headerBackTitle: '' }}
        />

        <Stack.Screen
          name="Profile"
          component={ProfileScreen}
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="Sessions"
          component={SessionsScreen}
          options={{ title: 'Активные сеансы', headerBackTitle: '' }}
        />

        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ title: 'Настройки', headerBackTitle: '' }}
        />

        <Stack.Screen
          name="Announcements"
          component={AnnouncementsScreen}
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="CreateGroup"
          component={CreateGroupScreen}
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="GroupInfo"
          component={GroupInfoScreen}
          options={({ route }) => ({
            title: 'Информация о группе',
            headerBackTitle: '',
          })}
        />
      </Stack.Navigator>

      <InAppNotificationBanner />
    </View>
  );
}