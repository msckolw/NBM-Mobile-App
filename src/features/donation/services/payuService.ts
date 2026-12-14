import PayUBizSdk from 'payu-non-seam-less-react';
import {DeviceEventEmitter} from 'react-native';
import {
  cancelDonation,
  getDonationStatus,
  getDonationStatusByTxnid,
} from './donationApi';
import {ENV} from '../../../config/env';
import {devLog} from '../../../utils/devLog';
import {isNoUpiAppError, NO_UPI_APP_MESSAGE, NO_UPI_APP_TITLE} from './upiError';
import type {PayUCheckoutFields} from '../types/donation';

let currentDonationId: string | null = null;
let payUListenersInitialized = false;
export const PAYMENT_VERIFIED_EVENT = 'PAYMENT_VERIFIED';
export const PAYMENT_ERROR_EVENT = 'PAYMENT_ERROR';
export type PayUPaymentParams = PayUCheckoutFields;

export type DonationPaymentStatus =
  | 'success'
  | 'failed'
  | 'pending'
  | 'cancelled';





export const startPayUPayment = async (
  paymentParams: PayUPaymentParams,
  donationId: string,
) => {
  currentDonationId = donationId;

  const paymentObject = {
    payUPaymentParams: {
      key: paymentParams.key,
      transactionId: paymentParams.txnid,
      amount: paymentParams.amount,
      productInfo: paymentParams.productinfo,
      firstName: paymentParams.firstname,
      email: paymentParams.email,
      phone: paymentParams.phone,
      environment: ENV.PAYU_ENVIRONMENT,
      android_surl: paymentParams.surl,
      android_furl: paymentParams.furl,
      ios_surl: paymentParams.surl,
      ios_furl: paymentParams.furl,
      hash: paymentParams.hash,
      userCredential: `${paymentParams.key}:${paymentParams.email}`,
    },
  };
  
  devLog('Opening PayU CheckoutPro', {
    transactionId: paymentObject.payUPaymentParams.transactionId,
  });
  PayUBizSdk.openCheckoutScreen(paymentObject);
};


const pollDonationStatus = async (donationId: string) => {
  const maxAttempts = 6;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const status = await getDonationStatus(donationId);

    devLog(`Donation payment status (attempt ${attempt + 1})`, status);

    if (status.status !== 'pending') {
      return status;
    }

    await new Promise<void>(resolve => setTimeout(resolve, 10_000));
  }

  return null;
};


export const initializePayUListeners = () => {
  if (payUListenersInitialized) {
    return () => {};
  }
  
  payUListenersInitialized = true;

  const subscriptions = [
    DeviceEventEmitter.addListener('generateHash', async data => {
      const hashName = data?.hashName;
      const hashString = data?.hashString;

      devLog('PayU generateHash', {
        hashName,
        fields: Object.keys(data ?? {}),
      });

      if (
        typeof hashName !== 'string' ||
        typeof hashString !== 'string' ||
        !hashString
      ) {
        devLog('PayU hash generation skipped', {hashName});
        return;
      }

      try {
        // Sign the exact bytes PayU supplied. Rebuilding auxiliary strings
        // produces a hash for a different input and CheckoutPro returns 5019.
        const hashRequest: {
          hashName: string;
          hashString: string;
          hashType?: string;
          postSalt?: string;
        } = {hashName, hashString};

        if (typeof data.hashType === 'string' && data.hashType) {
          hashRequest.hashType = data.hashType;
        }
        if (typeof data.postSalt === 'string' && data.postSalt) {
          hashRequest.postSalt = data.postSalt;
        }

        devLog('PayU hash request', {hashName});

        const response = await PayUBizSdk.makeHttpRequest(
          `${ENV.API_BASE_URL}/payments/payu/hash`,
          'POST',
          JSON.stringify(hashRequest),
          {
            'Content-Type': 'application/json',
          },
        );

        devLog('PayU hash response received', {hashName});

        const parsedResponse =
          typeof response === 'string'
            ? JSON.parse(response)
            : response;

        const hash = parsedResponse?.[hashName];

        if (!hash) {
          devLog('PayU hash missing for command', {hashName});
          return;
        }

        PayUBizSdk.hashGenerated({
          [hashName]: hash,
        });
      } catch (error) {
        devLog('PayU hash generation failed', error);
      }
    }),

    DeviceEventEmitter.addListener('onPaymentSuccess', async data => {
      devLog('PayU success callback received');

      let payuResponse: any;

      try {
        payuResponse =
          typeof data?.payuResponse === 'string'
            ? JSON.parse(data.payuResponse)
            : data?.payuResponse;
      } catch (error) {
        devLog('Failed to parse PayU response:', error);
        return;
      }

      const txnid = payuResponse?.txnid;

      if (!txnid) {
        devLog('PayU success callback missing txnid');
        return;
      }

      devLog('PayU payment success, verifying txnid', {txnid});

      try {
        // First, resolve the transaction to our donation.
        const initialStatus = await getDonationStatusByTxnid(txnid);

        devLog('Initial verified payment status', {
          status: initialStatus?.status,
        });

        if (initialStatus.status !== 'pending') {
          devLog('Final donation payment status', {
            status: initialStatus.status,
          });
          DeviceEventEmitter.emit(
            PAYMENT_VERIFIED_EVENT,
            initialStatus.status,
          );
          return;
        }

        // Payment is still pending — poll using donationId.
        const finalStatus = await pollDonationStatus(
          initialStatus.donationId,
        );

        if (!finalStatus) {
          devLog('Donation payment status still pending after polling');
          DeviceEventEmitter.emit(
            PAYMENT_VERIFIED_EVENT,
            'pending',
          );
          return;
        }

        if (finalStatus.status === 'success') {
          devLog('Donation payment verified successfully');
          DeviceEventEmitter.emit(
            PAYMENT_VERIFIED_EVENT,
            'success',
          );
        } else if (finalStatus.status === 'failed') {
          devLog('Donation payment verification failed');
          DeviceEventEmitter.emit(
            PAYMENT_VERIFIED_EVENT,
            'failed',
          );
        }
      } catch (error) {
        devLog('Donation payment verification failed', error);
        DeviceEventEmitter.emit(
          PAYMENT_VERIFIED_EVENT,
          'pending',
        );
      }
    }),
    DeviceEventEmitter.addListener(
      'onPaymentFailure',
      async data => {
        devLog('PayU failure callback received', data ?? {});

        if (isNoUpiAppError(data)) {
          devLog('PayU failure was caused by a missing UPI app');

          if (currentDonationId) {
            try {
              await cancelDonation(currentDonationId);
            } catch (error) {
              devLog('Failed to cancel donation after no-UPI-app failure', error);
            }
          }

          DeviceEventEmitter.emit(PAYMENT_ERROR_EVENT, {
            title: NO_UPI_APP_TITLE,
            message: NO_UPI_APP_MESSAGE,
          });
          return;
        }

        if (!currentDonationId) {
          devLog(
            'Cannot cancel failed donation: current donation ID is missing',
          );

          DeviceEventEmitter.emit(
            PAYMENT_VERIFIED_EVENT,
            'failed',
          );

          return;
        }

        try {
          await cancelDonation(currentDonationId);

          devLog('Failed donation cancelled successfully', {
            donationId: currentDonationId,
          });

          DeviceEventEmitter.emit(
            PAYMENT_VERIFIED_EVENT,
            'failed',
          );
        } catch (error) {
          devLog('Failed to cancel donation after PayU failure', error);

          DeviceEventEmitter.emit(
            PAYMENT_VERIFIED_EVENT,
            'failed',
          );
        }
      },
    ),

    DeviceEventEmitter.addListener(
      'onPaymentCancel',
      async () => {
        devLog('PayU cancel callback received');
    
        if (!currentDonationId) {
          devLog('Cannot cancel donation: current donation ID is missing');
    
          DeviceEventEmitter.emit(
            PAYMENT_VERIFIED_EVENT,
            'failed',
          );
    
          return;
        }
    
        try {
          await cancelDonation(currentDonationId);
    
          devLog('Donation cancelled successfully', {
            donationId: currentDonationId,
          });
    
          DeviceEventEmitter.emit(
            PAYMENT_VERIFIED_EVENT,
            'cancelled',
          );
        } catch (error) {
          devLog(
            'Failed to cancel donation after PayU cancellation',
            error,
          );
    
          DeviceEventEmitter.emit(
            PAYMENT_VERIFIED_EVENT,
            'failed',
          );
        }
      },
    ),

    DeviceEventEmitter.addListener('onError', async data => {
      devLog('PayU onError', data ?? {});

      if (isNoUpiAppError(data)) {
        devLog('PayU reported that no UPI app is available');

        if (currentDonationId) {
          try {
            await cancelDonation(currentDonationId);
          } catch (error) {
            devLog('Failed to cancel donation after no-UPI-app error', error);
          }
        }

        DeviceEventEmitter.emit(PAYMENT_ERROR_EVENT, {
          title: NO_UPI_APP_TITLE,
          message: NO_UPI_APP_MESSAGE,
        });
        return;
      }

      if (data?.errorCode === '5019' && currentDonationId) {
        try {
          const status = await getDonationStatus(currentDonationId);
    
          devLog('Donation status after PayU 5019', {
            status: status?.status,
          });
    
          if (status.status === 'success') {
            DeviceEventEmitter.emit(
              PAYMENT_VERIFIED_EVENT,
              'success',
            );
            return;
          }
    
          if (status.status === 'failed') {
            DeviceEventEmitter.emit(
              PAYMENT_VERIFIED_EVENT,
              'failed',
            );
            return;
          }
    
          DeviceEventEmitter.emit(
            PAYMENT_VERIFIED_EVENT,
            'pending',
          );
          return;
        } catch (error) {
          devLog('Failed to verify donation after PayU 5019', error);
    
          DeviceEventEmitter.emit(
            PAYMENT_VERIFIED_EVENT,
            'pending',
          );
          return;
        }
      }
    
      DeviceEventEmitter.emit(
        PAYMENT_VERIFIED_EVENT,
        'failed',
      );
    }),
  ];

  return () => {
    subscriptions.forEach(subscription => subscription.remove());
    payUListenersInitialized = false;
  };
};

