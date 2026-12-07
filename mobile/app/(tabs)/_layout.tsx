import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '@/context/AuthContext'
import { Colors } from '@/components/ui'
import { useMemo } from 'react'

function getNavItems(role: string) {
  const items: Array<{
    name: string
    label: string
    icon: any
    focusedIcon: any
    roles: string[]
  }> = [
    { name: 'dashboard', label: 'Dashboard', icon: 'home-outline', focusedIcon: 'home', roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'DRIVER', 'ACCOUNTANT'] },
    { name: 'trips', label: 'Trips', icon: 'list-outline', focusedIcon: 'list', roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'DRIVER', 'ACCOUNTANT'] },
    { name: 'vehicles', label: 'Vehicles', icon: 'truck-outline', focusedIcon: 'truck', roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER'] },
    { name: 'drivers', label: 'Drivers', icon: 'people-outline', focusedIcon: 'people', roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER'] },
    { name: 'ledger', label: 'Ledger', icon: 'wallet-outline', focusedIcon: 'wallet', roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'ACCOUNTANT'] },
    { name: 'maintenance', label: 'Maintenance', icon: 'construct-outline', focusedIcon: 'construct', roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'DRIVER'] },
    { name: 'compliance', label: 'Compliance', icon: 'shield-checkmark-outline', focusedIcon: 'shield-checkmark', roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER'] },
    { name: 'reports', label: 'Reports', icon: 'bar-chart-outline', focusedIcon: 'bar-chart', roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'ACCOUNTANT'] },
    { name: 'users', label: 'Users', icon: 'person-outline', focusedIcon: 'person', roles: ['SUPER_ADMIN', 'ADMIN'] },
    { name: 'profile', label: 'Profile', icon: 'person-outline', focusedIcon: 'person', roles: ['SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'DRIVER', 'ACCOUNTANT'] },
  ]

  return items.filter(item => item.roles.includes(role))
}

export default function TabsLayout() {
  const { session, isLoading, logout } = useAuth()

  if (isLoading) {
    return null
  }

  const navItems = useMemo(() => getNavItems(session?.role ?? ''), [session?.role])

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.brand600,
        tabBarInactiveTintColor: Colors.ink400,
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopWidth: 1,
          borderTopColor: Colors.ink200,
          height: 60,
          paddingBottom: 0,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
        },
        headerShown: false,
      }}
    >
      {navItems.map((item) => (
        <Tabs.Screen
          key={item.name}
          name={item.name}
          options={{
            title: item.label,
            tabBarIcon: ({ focused, color }) => (
              <Ionicons
                name={focused ? item.focusedIcon : item.icon}
                size={24}
                color={color}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  )
}