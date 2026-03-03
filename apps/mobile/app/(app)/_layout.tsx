import { Tabs } from 'expo-router';
import { View, Text } from 'react-native';

function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  return (
    <View className="items-center">
      <Text className={`text-xs mt-1 ${focused ? 'text-orange-600 font-semibold' : 'text-gray-400'}`}>
        {name}
      </Text>
    </View>
  );
}

export default function AppLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: '#F97316' },
        headerTintColor: '#fff',
        tabBarActiveTintColor: '#EA580C',
        tabBarInactiveTintColor: '#9CA3AF',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'ໜ້າຫຼັກ',
          tabBarLabel: ({ focused }) => <TabIcon name="ໜ້າຫຼັກ" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="pos"
        options={{
          title: 'ຂາຍສິນຄ້າ',
          tabBarLabel: ({ focused }) => <TabIcon name="ຂາຍ" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'ອໍເດີ',
          tabBarLabel: ({ focused }) => <TabIcon name="ອໍເດີ" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'ຕັ້ງຄ່າ',
          tabBarLabel: ({ focused }) => <TabIcon name="ຕັ້ງຄ່າ" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
