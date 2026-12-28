import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Controller, useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import Input from '../../../components/common/Input';
import {useTheme} from '../../../context/ThemeContext';
import {donationSchema} from '../schemas/donationSchema';
import type {DonationFormValues} from '../schemas/donationSchema';
import type {
  DonationFormData,
  DonationPaymentMethod,
} from '../types/donation';
import {createDonation, getDonationCheckout} from '../services/donationApi';
import {savePendingDonationId} from '../services/donationStorage';
import uuid from 'react-native-uuid';
import {
  DonationPaymentStatus,
  initializePayUListeners,
  PAYMENT_ERROR_EVENT,
  PAYMENT_VERIFIED_EVENT,
  startPayUPayment,
} from '../services/payuService';
import {hasUpiAppInstalled} from '../services/upiApp';
import {NO_UPI_APP_MESSAGE, NO_UPI_APP_TITLE} from '../services/upiError';
import {showToast} from '../../../services/ui/toastService';
import {DeviceEventEmitter} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {devLog} from '../../../utils/devLog';
import {recordError} from '../../../services/monitoring/crashlytics';
import type {RootStackNavigationProp} from '../../../types/navigation';


const PRESET_AMOUNTS = [50, 100, 200, 500, 1000];

const PAYMENT_METHODS: {
  label: string;
  value: DonationPaymentMethod;
}[] = [
  {value: 'upi', label: 'UPI'},
  {value: 'card', label: 'Card'},
  {value: 'netbanking', label: 'Net Banking'},
];

type DonationProps = {
  navigation?: Pick<RootStackNavigationProp, 'replace'>;
};

const Donation = ({navigation}: DonationProps) => {
  const {theme} = useTheme();
  const isDark = theme === 'dark';

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    getValues,
    reset,
    formState: {errors},
  } = useForm<DonationFormValues>({
    resolver: zodResolver(donationSchema),
    defaultValues: {
      amount: 50,
      firstname: '',
      email: '',
      phone: '',
      method: 'all',
    },
    mode: 'onSubmit',
  });
  const inFlight = useRef(false);
  const submittedAmount = useRef<number | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const amount = watch('amount');
  const method = watch('method');
  const selectedMethodLabel = PAYMENT_METHODS.find(item => item.value === method)?.label;


    useEffect(() => {
      devLog('PayU listeners initialized');
      return initializePayUListeners();
    }, []);

   
useEffect(() => {
  const subscription = DeviceEventEmitter.addListener(
    PAYMENT_VERIFIED_EVENT,
    async (status: DonationPaymentStatus) => {
      devLog('Donation payment verified event', {status});

      if (status === 'success') {
        inFlight.current = false;
        reset({
          amount: 50,
          firstname: '',
          email: '',
          phone: '',
          method: 'all',
        });
        navigation?.replace('DonationSuccess', {
          amount: submittedAmount.current,
        });
        return;
      }

      if (status === 'failed') {
        inFlight.current = false;

        if (
          getValues('method') === 'upi' &&
          !(await hasUpiAppInstalled())
        ) {
          showToast({
            type: 'error',
            title: NO_UPI_APP_TITLE,
            message: NO_UPI_APP_MESSAGE,
          });
          return;
        }

        showToast({
          type: 'error',
          title: 'Payment Failed',
          message: 'Your donation could not be completed.',
        });
        return;
      }

      if (status === 'cancelled') {
        inFlight.current = false;

        showToast({
          type: 'info',
          title: 'Payment Cancelled',
          message: 'The donation payment was cancelled.',
        });
        return;
      }

      if (status === 'pending') {
        inFlight.current = false;

        showToast({
          type: 'info',
          title: 'Payment Pending',
          message:
            'Your payment is being verified. Please do not make another payment yet.',
        });
      }
    },
  );

  return () => subscription.remove();
}, [navigation, reset, getValues]);

useEffect(() => {
  const subscription = DeviceEventEmitter.addListener(
    PAYMENT_ERROR_EVENT,
    ({title, message}: {title: string; message: string}) => {
      inFlight.current = false;
      showToast({type: 'error', title, message});
    },
  );

  return () => subscription.remove();
}, []);

useFocusEffect(
  useCallback(() => {
    return () => {
      // Reset form fields and validation state.
      reset({
        amount: 50,
        firstname: '',
        email: '',
        phone: '',
        method: 'all',
      });

      // Reset local UI state.
      setIsSubmitting(false);
      inFlight.current = false;
    };
  }, [reset]),
);


    const handleDonate = async (data: DonationFormValues) => {
      if (inFlight.current) {
        devLog('Donation already in progress');
        return;
      }

      inFlight.current = true;
      submittedAmount.current = Number(data.amount) || undefined;

      devLog('HANDLE DONATE CALLED', {at: new Date().toISOString()});
      try {
        setIsSubmitting(true);

        if (data.method === 'upi' && !(await hasUpiAppInstalled())) {
          inFlight.current = false;
          showToast({
            type: 'error',
            title: NO_UPI_APP_TITLE,
            message: NO_UPI_APP_MESSAGE,
          });
          return;
        }

        const idempotencyKey = uuid.v4() as string;

        devLog('Donation form submitted', {idempotencyKey});

        const requestCreateDonation: DonationFormData & {
          platform: 'app';
          idempotencyKey: string;
        } = {
          ...data,
          platform: 'app',
          idempotencyKey,
        };
        devLog('Creating donation', {
          platform: requestCreateDonation.platform,
        });

        const response = await createDonation(requestCreateDonation);

        await savePendingDonationId(response.id);

        const checkoutResponse = await getDonationCheckout(response.id);
        devLog('Checkout fields received', {
          donationId: response.id,
          txnid: checkoutResponse?.checkout?.fields?.txnid,
        });

        await startPayUPayment(
          checkoutResponse.checkout.fields,
          response.id,
        );

        devLog('Donation created', {id: response.id});
      } catch (error) {
        devLog('Donation creation failed', error);
        recordError(
          error instanceof Error
            ? error
            : new Error('Donation creation failed'),
          'Donation creation failed',
        );

        inFlight.current = false;

        showToast({
          type: 'error',
          title: 'Donation Failed',
          message: 'Unable to create the donation. Please try again.',
        });
      } finally {
        setIsSubmitting(false);
      }
    };

  return (
    <SafeAreaView
    edges={['bottom']}
    style={{
      flex: 1,
      backgroundColor: theme === 'light' ? '#FFFFFF' : '#000000',
    }}
  >
          <KeyboardAvoidingView
    style={styles.keyboardAvoidingView}
    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          {
            backgroundColor: isDark ? '#121212' : '#fff',
          },
        ]}
        keyboardShouldPersistTaps="handled">
        {/* Header */}
        {/* <Text
          style={[
            styles.title,
            {
              color: isDark ? '#fff' : '#111',
            },
          ]}>
          Support Unbiased Journalism
        </Text>

        <Text
          style={[
            styles.description,
            {
              color: isDark ? '#bbb' : '#555',
            },
          ]}>
          Every rupee helps us deliver independent, fact-based
          reporting.
        </Text> */}

 

<Text style={[styles.description, {color: isDark ? '#ccc' : '#444'}]}>
  Every rupee counts towards better journalism.
</Text>

        {/* Amount */}
        <Text
          style={[
            styles.sectionTitle,
            {
              color: isDark ? '#fff' : '#111',
            },
          ]}>
          Select Amount
        </Text>

        <View style={styles.amountContainer}>
          {PRESET_AMOUNTS.map(value => {
            const selected = amount === value;

            return (
                <Pressable
                key={value}
                onPress={() =>
                  setValue('amount', value, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                style={[
                  styles.amountButton,
                  {
                    backgroundColor: selected
                    ? '#1D3C75'
                    : isDark
                      ? '#1A1A1A'
                      : '#f2f2f2',
                  },
                ]}>
                <Text
                  style={[
                    styles.amountText,
                    {
                        color: selected
                        ? '#fff'
                        : isDark
                          ? '#fff'
                          : '#111',
                    },
                  ]}>
                  ₹{value}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Controller
          control={control}
          name="amount"
          render={({field: {value}}) => (
            <Input
              label="Custom Amount"
              value={value === 50 ? '' : String(value ?? '')}
              onChangeText={text => {
                setValue('amount', text === '' ? 0 : Number(text), {
                  shouldValidate: true,
                });
              }}
              keyboardType="number-pad"
              placeholder="Enter amount"
              error={errors.amount?.message}
            />
          )}
        />

        {/* Payment Method */}
        <Text
          style={[
            styles.sectionTitle,
            {
              color: isDark ? '#fff' : '#111',
            },
          ]}>
          Payment Method
        </Text>

        <View style={styles.methodContainer}>
          {PAYMENT_METHODS.map(item => {
            const selected = method === item.value;

            return (
              <Pressable
                key={item.value}
                onPress={() =>
                  setValue('method', item.value, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                style={[
                  styles.methodButton,
                  {
                    backgroundColor: selected
                    ? '#1D3C75'
                    : isDark
                      ? '#1A1A1A'
                      : '#f2f2f2',
                  },
                ]}>
                <Text
                  style={[
                    styles.methodText,
                    {
                        color: selected
                        ? '#fff'
                        : isDark
                          ? '#fff'
                          : '#111',
                    },
                  ]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Full Name */}
        <Controller
          control={control}
          name="firstname"
          render={({field: {onChange, onBlur, value}}) => (
            <Input
              label="Full Name *"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="Enter your full name"
              autoCapitalize="words"
              keyboardType="default"
              autoCorrect={false}
              error={errors.firstname?.message}
            />
          )}
        />

        {/* Email */}
        <Controller
          control={control}
          name="email"
          render={({field: {onChange, onBlur, value}}) => (
            <Input
              label="Email Address *"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              error={errors.email?.message}
            />
          )}
        />

        {/* Phone */}
        <Controller
          control={control}
          name="phone"
          render={({field: {onChange, onBlur, value}}) => (
            <Input
              label="Mobile Number *"
              value={value}
              onChangeText={text => {
                const numericValue = text
                  .replace(/\D/g, '')
                  .slice(0, 10);

                onChange(numericValue);
              }}
              onBlur={onBlur}
              placeholder="10-digit mobile number"
              keyboardType="phone-pad"
              maxLength={10}
              autoComplete="tel"
              error={errors.phone?.message}
            />
          )}
        />

        {/* Summary */}
        <Text style={[styles.summary, {color: isDark ? '#ccc' : '#444'}]}>
        You are donating ₹{amount || 0} via{' '} • {selectedMethodLabel}
</Text>

        {/* Donate */}
        <Pressable
  disabled={isSubmitting}
  onPress={() => {
    handleSubmit(handleDonate)();
  }}
  style={[
    styles.donateButton,
    {
      opacity: isSubmitting ? 0.6 : 1,
    },
  ]}>
  {isSubmitting ? (
    <View style={styles.processingContent}>
      <ActivityIndicator size="small" color="#fff" />
      <Text style={styles.donateButtonText}>Processing...</Text>
    </View>
  ) : (
    <Text style={styles.donateButtonText}>
      {`Donate ₹${amount || 0} →`}
    </Text>
  )}
</Pressable>

        {/* Legal */}
        <Text
          style={[
            styles.legal,
            {
              color: isDark ? '#999' : '#777',
            },
          ]}>
          By donating, you agree to the Terms & Conditions and
          Refund Policy.
        </Text>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },

  keyboardAvoidingView: {
    flex: 1,
  },

  container: {
    paddingHorizontal: 16,
    // paddingBottom: 40,
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },

  description: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 20,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },

  amountContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },

  amountButton: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 999,
  },
  
  amountText: {
    fontSize: 15,
    fontWeight: '600',
  },

  methodContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },

  methodButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 999,
    alignItems: 'center',
  },
  
  methodText: {
    fontSize: 14,
    fontWeight: '600',
  },

  summary: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 16,
  },

  donateButton: {
    backgroundColor: '#1D3C75',
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
  },
  
  donateButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },

  legal: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 16,
  },
  processingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});

export default Donation;