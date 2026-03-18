import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '../app/auth/LoginScreen';
import RegisterScreen from '../app/auth/RegisterScreen';
import DiagnosticsScreen from '../app/debug/DiagnosticsScreen';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  Diagnostics: undefined;
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

export default function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen
        name="Diagnostics"
        component={DiagnosticsScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}