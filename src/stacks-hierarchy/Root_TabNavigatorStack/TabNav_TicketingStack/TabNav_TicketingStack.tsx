import React from 'react';
import {createStackNavigator} from '@react-navigation/stack';
import {Ticketing_NotEnabledScreen} from './Ticketing_NotEnabledScreen';
import {Ticketing_RootScreen} from '@atb/stacks-hierarchy/Root_TabNavigatorStack/TabNav_TicketingStack/Ticketing_RootScreen';
import {useRemoteConfigContext} from '@atb/modules/remote-config';
import {Ticketing_PurchaseHistoryScreen} from './Ticketing_PurchaseHistoryScreen';
import {TicketingStackParams} from './navigation-types';
import {
  fullWidthScreenLayout,
  paddedScreenLayout,
} from '@atb/components/screen-layout';

const Stack = createStackNavigator<TicketingStackParams>();

export const TabNav_TicketingStack = () => {
  const {enable_ticketing} = useRemoteConfigContext();
  return (
    <Stack.Navigator
      screenLayout={paddedScreenLayout}
      screenOptions={{headerShown: false}}
    >
      {!enable_ticketing && (
        <Stack.Screen
          name="Ticketing_NotEnabledScreen"
          component={Ticketing_NotEnabledScreen}
        />
      )}
      {enable_ticketing && (
        <Stack.Screen
          name="Ticketing_RootScreen"
          component={Ticketing_RootScreen}
          // Hosts a nested material top tab navigator
          layout={fullWidthScreenLayout}
        />
      )}
      <Stack.Screen
        name="Ticketing_PurchaseHistoryScreen"
        component={Ticketing_PurchaseHistoryScreen}
      />
    </Stack.Navigator>
  );
};
