import React from 'react';
import {View, Text, StyleSheet, Pressable} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useTheme} from '../../../context/ThemeContext';
import type {RootStackScreenProps} from '../../../types/navigation';

type Props = RootStackScreenProps<'DonationSuccess'>;

const DonationSuccessScreen = ({navigation, route}: Props) => {
  const {theme} = useTheme();
  const isDark = theme === 'dark';
  const amount = route.params?.amount;

  const goHome = () => {
    navigation.reset({
      index: 0,
      routes: [{name: 'Tabs'}],
    });
  };

  return (
    <SafeAreaView
      style={[
        styles.container,
        {backgroundColor: isDark ? '#000000' : '#FFFFFF'},
      ]}>
      <View style={styles.content}>
        <View
          style={[
            styles.successIcon,
            {backgroundColor: isDark ? '#0F2E1B' : '#E5F7EC'},
          ]}>
          <Text style={styles.checkmark}>✓</Text>
        </View>

        <Text
          style={[
            styles.title,
            {color: isDark ? '#FFFFFF' : '#111111'},
          ]}>
          Thank You!
        </Text>

        {!!amount && (
          <Text
            style={[
              styles.amount,
              {color: isDark ? '#FFFFFF' : '#1D3C75'},
            ]}>
            ₹{amount}
          </Text>
        )}

        <Text
          style={[
            styles.message,
            {color: isDark ? '#AAAAAA' : '#555555'},
          ]}>
          Your donation has been received. Thank you for supporting
          independent journalism at NoBiasNews.
        </Text>

        <Pressable
          style={styles.button}
          onPress={goHome}
          accessibilityRole="button">
          <Text style={styles.buttonText}>Back to Home</Text>
        </Pressable>

        <Pressable
          style={styles.secondaryButton}
          onPress={() => navigation.replace('Donation')}
          accessibilityRole="button">
          <Text
            style={[
              styles.secondaryButtonText,
              {color: isDark ? '#FFFFFF' : '#1D3C75'},
            ]}>
            Make another donation
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  successIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  checkmark: {
    fontSize: 48,
    color: '#16803D',
    fontWeight: '700',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 12,
  },
  amount: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 12,
  },
  message: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 32,
  },
  button: {
    backgroundColor: '#1D3C75',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 999,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
});

export default DonationSuccessScreen;
