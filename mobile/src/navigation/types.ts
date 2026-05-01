import { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Register: undefined;
};

export type MainTabsParamList = {
  Discover: undefined;
  Questionnaires: undefined;
  Matches: undefined;
  Profile: undefined;
};

export type AppStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabsParamList>;
  Questionnaire: { idOrSlug: string };
  Chat: { conversationId: string; otherDisplayName: string };
  UserDetail: { userId: string };
};

export type RootStackParamList = AuthStackParamList & AppStackParamList;
