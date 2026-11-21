import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {WebView} from 'react-native-webview';
import type {RootStackScreenProps} from '../../../types/navigation';

export default function WebViewScreen({
  route,
}: RootStackScreenProps<'WebViewScreen'>) {
  const {url} = route.params ?? {};

  if (!url || !/^https?:\/\//i.test(url)) {
    return (
      <View style={styles.fallback}>
        <Text style={styles.fallbackText}>
          This link cannot be opened for security reasons.
        </Text>
      </View>
    );
  }

  return (
    <WebView
      source={{uri: url}}
      originWhitelist={['https://*', 'http://*']}
    />
  );
}

const styles = StyleSheet.create({
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  fallbackText: {
    fontSize: 15,
    textAlign: 'center',
    color: '#666666',
  },
});
