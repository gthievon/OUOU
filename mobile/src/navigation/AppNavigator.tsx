import React from 'react';
import { Text } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AppStackParamList, MainTabsParamList } from './types';
import { DiscoverScreen } from '../screens/main/DiscoverScreen';
import { QuestionnairesScreen } from '../screens/main/QuestionnairesScreen';
import { QuestionnaireScreen } from '../screens/main/QuestionnaireScreen';
import { MatchesScreen } from '../screens/main/MatchesScreen';
import { ProfileScreen } from '../screens/main/ProfileScreen';
import { ChatScreen } from '../screens/main/ChatScreen';
import { colors } from '../theme';

const Tabs = createBottomTabNavigator<MainTabsParamList>();
const Stack = createNativeStackNavigator<AppStackParamList>();

function tabIcon(emoji: string) {
  return ({ focused }: { focused: boolean }) => (
    <Text style={{ fontSize: focused ? 26 : 22, opacity: focused ? 1 : 0.5 }}>{emoji}</Text>
  );
}

function MainTabs() {
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.bg,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tabs.Screen
        name="Discover"
        component={DiscoverScreen}
        options={{ title: 'Découvrir', tabBarIcon: tabIcon('🔥') }}
      />
      <Tabs.Screen
        name="Questionnaires"
        component={QuestionnairesScreen}
        options={{ title: 'Quizz', tabBarIcon: tabIcon('❓') }}
      />
      <Tabs.Screen
        name="Matches"
        component={MatchesScreen}
        options={{ title: 'Messages', tabBarIcon: tabIcon('💬') }}
      />
      <Tabs.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: 'Profil', tabBarIcon: tabIcon('👤') }}
      />
    </Tabs.Navigator>
  );
}

export function AppNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="Questionnaire" component={QuestionnaireScreen} />
      <Stack.Screen name="Chat" component={ChatScreen} />
    </Stack.Navigator>
  );
}
