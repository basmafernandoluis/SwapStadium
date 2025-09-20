const { registerRootComponent } = require('expo');
const React = require('react');
const { View, Text } = require('react-native');

function AppMinimal() {
  return React.createElement(
    View,
    { style: { flex: 1, alignItems: 'center', justifyContent: 'center' } },
    React.createElement(Text, null, 'Index Minimal (archived)')
  );
}

registerRootComponent(AppMinimal);
