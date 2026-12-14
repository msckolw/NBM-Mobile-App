declare module 'payu-non-seam-less-react' {
  type PayUPaymentParams = {
    key: string;
    transactionId: string;
    amount: string;
    productInfo: string;
    firstName: string;
    email: string;
    phone: string;
    android_surl: string;
    android_furl: string;
    ios_surl: string;
    ios_furl: string;
    hash: string;
    userCredential: string;
    [key: string]: unknown;
  };

  type PayUCheckoutProConfig = Record<string, unknown>;

  type PayUPaymentObject = {
    payUPaymentParams: PayUPaymentParams;
    payUCheckoutProConfig?: PayUCheckoutProConfig;
  };

  const PayUBizSdk: {
    openCheckoutScreen: (paymentObject: PayUPaymentObject) => void;
    makeHttpRequest: (
      url: string,
      method: string,
      body: string,
      headers: Record<string, string>,
    ) => Promise<string>;
    hashGenerated: (hashResponse: Record<string, string>) => void;
  };

  export default PayUBizSdk;
}
