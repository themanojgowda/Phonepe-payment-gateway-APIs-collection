// Data-driven catalog of PhonePe flows, mirroring the Postman collections.
// Each request has a templated `path` and `body` using {{field}} placeholders
// that the FlowRunner substitutes from the editable field values.
// Numbers are inserted raw ({{amount}}); strings are quoted ("{{merchant_order_id}}").

export const flows = [
  {
    id: 'standard-checkout',
    name: 'Standard Checkout',
    blurb: 'Hosted PayPage. Create an order, open redirectUrl, then check status.',
    requests: [
      {
        name: 'Create Payment',
        method: 'POST',
        path: '/checkout/v2/pay',
        fields: [
          { key: 'merchant_order_id', label: 'merchantOrderId', gen: 'ORDER' },
          { key: 'amount', label: 'amount (paise)', default: '10000' },
          { key: 'expire_after', label: 'expireAfter (sec)', default: '1200' },
          { key: 'redirect_url', label: 'redirectUrl', default: '' },
        ],
        body: `{
  "merchantOrderId": "{{merchant_order_id}}",
  "amount": {{amount}},
  "expireAfter": {{expire_after}},
  "metaInfo": { "udf1": "test" },
  "paymentFlow": {
    "type": "PG_CHECKOUT",
    "merchantUrls": { "redirectUrl": "{{redirect_url}}" }
  }
}`,
        opensRedirect: true,
      },
      {
        name: 'Order Status',
        method: 'GET',
        path: '/checkout/v2/order/{{merchant_order_id}}/status',
        query: { details: 'true' },
        fields: [{ key: 'merchant_order_id', label: 'merchantOrderId' }],
      },
      {
        name: 'Refund',
        method: 'POST',
        path: '/payments/v2/refund',
        fields: [
          { key: 'merchant_refund_id', label: 'merchantRefundId', gen: 'REFUND' },
          { key: 'merchant_order_id', label: 'originalMerchantOrderId' },
          { key: 'refund_amount', label: 'amount (paise)', default: '100' },
        ],
        body: `{
  "merchantRefundId": "{{merchant_refund_id}}",
  "originalMerchantOrderId": "{{merchant_order_id}}",
  "amount": {{refund_amount}}
}`,
      },
    ],
  },

  {
    id: 'custom-checkout',
    name: 'Custom Checkout',
    blurb: 'API-only (paymentFlow.type = PG). UPI Intent / Collect / QR / NetBanking.',
    requests: [
      {
        name: 'UPI Intent',
        method: 'POST',
        path: '/payments/v2/pay',
        fields: [
          { key: 'merchant_order_id', label: 'merchantOrderId', gen: 'ORDER' },
          { key: 'amount', label: 'amount (paise)', default: '10000' },
          { key: 'target_app', label: 'targetApp', default: 'com.phonepe.app' },
          { key: 'device_os', label: 'deviceOS', default: 'ANDROID' },
        ],
        body: `{
  "merchantOrderId": "{{merchant_order_id}}",
  "amount": {{amount}},
  "paymentFlow": {
    "type": "PG",
    "paymentMode": { "type": "UPI_INTENT", "targetApp": "{{target_app}}" }
  },
  "deviceContext": { "deviceOS": "{{device_os}}" }
}`,
      },
      {
        name: 'UPI Collect',
        method: 'POST',
        path: '/payments/v2/pay',
        fields: [
          { key: 'merchant_order_id', label: 'merchantOrderId', gen: 'ORDER' },
          { key: 'amount', label: 'amount (paise)', default: '10000' },
          { key: 'customer_vpa', label: 'vpa', default: 'success@ybl' },
        ],
        body: `{
  "merchantOrderId": "{{merchant_order_id}}",
  "amount": {{amount}},
  "paymentFlow": {
    "type": "PG",
    "message": "Test collect",
    "paymentMode": { "type": "UPI_COLLECT", "details": { "type": "VPA", "vpa": "{{customer_vpa}}" } }
  }
}`,
      },
      {
        name: 'UPI QR',
        method: 'POST',
        path: '/payments/v2/pay',
        fields: [
          { key: 'merchant_order_id', label: 'merchantOrderId', gen: 'ORDER' },
          { key: 'amount', label: 'amount (paise)', default: '10000' },
        ],
        body: `{
  "merchantOrderId": "{{merchant_order_id}}",
  "amount": {{amount}},
  "paymentFlow": { "type": "PG", "paymentMode": { "type": "UPI_QR" } }
}`,
      },
      {
        name: 'NetBanking',
        method: 'POST',
        path: '/payments/v2/pay',
        fields: [
          { key: 'merchant_order_id', label: 'merchantOrderId', gen: 'ORDER' },
          { key: 'amount', label: 'amount (paise)', default: '10000' },
          { key: 'bank_id', label: 'bankId', default: 'HDFC' },
          { key: 'redirect_url', label: 'redirectUrl', default: '' },
        ],
        body: `{
  "merchantOrderId": "{{merchant_order_id}}",
  "amount": {{amount}},
  "paymentFlow": {
    "type": "PG",
    "paymentMode": { "type": "NET_BANKING", "bankId": "{{bank_id}}" },
    "merchantUrls": { "redirectUrl": "{{redirect_url}}" }
  }
}`,
        opensRedirect: true,
      },
      {
        name: 'Order Status',
        method: 'GET',
        path: '/payments/v2/order/{{merchant_order_id}}/status',
        query: { details: 'true' },
        fields: [{ key: 'merchant_order_id', label: 'merchantOrderId' }],
      },
    ],
  },

  {
    id: 'v1-standard-checkout',
    name: 'V1 Standard Checkout',
    blurb: 'Legacy hosted PayPage. Signing happens securely on the local server using your V1 credentials.',
    requests: [
      {
        name: 'Initiate Pay Page', method: 'POST', path: '/pg/v1/pay', v1: true, opensRedirect: true,
        fields: [
          { key: 'v1_merchant_transaction_id', label: 'merchantTransactionId', gen: 'V1PAY' },
          { key: 'v1_merchant_user_id', label: 'merchantUserId', default: 'USER_001' },
          { key: 'amount', label: 'amount (paise)', default: '10000' },
          { key: 'redirect_url', label: 'redirectUrl', default: '' },
          { key: 'callback_url', label: 'callbackUrl', default: '' },
        ],
        body: `{
  "merchantTransactionId": "{{v1_merchant_transaction_id}}",
  "merchantUserId": "{{v1_merchant_user_id}}",
  "amount": {{amount}},
  "redirectUrl": "{{redirect_url}}",
  "redirectMode": "REDIRECT",
  "callbackUrl": "{{callback_url}}",
  "mobileNumber": "9999999999",
  "paymentInstrument": { "type": "PAY_PAGE" }
}`,
      },
      { name: 'Transaction Status', method: 'GET', path: '/pg/v1/status/{{v1_merchant_transaction_id}}', v1: true, fields: [{ key: 'v1_merchant_transaction_id', label: 'merchantTransactionId' }] },
    ],
  },

  {
    id: 'v1-custom-checkout',
    name: 'V1 Custom Checkout',
    blurb: 'Legacy API checkout for UPI, NetBanking, and Card. The V1 server proxy signs every request and encrypts card details.',
    requests: [
      {
        name: 'UPI Intent', method: 'POST', path: '/pg/v1/pay', v1: true,
        fields: [{ key: 'v1_merchant_transaction_id', label: 'merchantTransactionId', gen: 'V1INTENT' }, { key: 'amount', label: 'amount (paise)', default: '10000' }, { key: 'callback_url', label: 'callbackUrl', default: '' }],
        body: `{ "merchantTransactionId": "{{v1_merchant_transaction_id}}", "amount": {{amount}}, "callbackUrl": "{{callback_url}}", "deviceContext": { "deviceOS": "ANDROID" }, "paymentInstrument": { "type": "UPI_INTENT", "targetApp": "com.phonepe.app" } }`,
      },
      {
        name: 'UPI QR', method: 'POST', path: '/pg/v1/pay', v1: true,
        fields: [{ key: 'v1_merchant_transaction_id', label: 'merchantTransactionId', gen: 'V1QR' }, { key: 'amount', label: 'amount (paise)', default: '10000' }, { key: 'callback_url', label: 'callbackUrl', default: '' }],
        body: `{ "merchantTransactionId": "{{v1_merchant_transaction_id}}", "amount": {{amount}}, "callbackUrl": "{{callback_url}}", "paymentInstrument": { "type": "UPI_QR" } }`,
      },
      {
        name: 'Card (UAT)', method: 'POST', path: '/pg/v1/pay', v1: true, opensRedirect: true,
        fields: [{ key: 'v1_merchant_transaction_id', label: 'merchantTransactionId', gen: 'V1CARD' }, { key: 'amount', label: 'amount (paise)', default: '10000' }, { key: 'redirect_url', label: 'redirectUrl', default: '' }, { key: 'callback_url', label: 'callbackUrl', default: '' }],
        body: `{ "merchantTransactionId": "{{v1_merchant_transaction_id}}", "merchantUserId": "USER_001", "amount": {{amount}}, "redirectUrl": "{{redirect_url}}", "redirectMode": "REDIRECT", "callbackUrl": "{{callback_url}}", "paymentInstrument": { "type": "CARD", "authMode": "3DS", "saveCard": false, "cardDetails": { "cardNumber": "4208585190116667", "cvv": "508", "encryptionKeyId": 1, "cardHolderName": "UAT Test Card", "expiry": { "month": "06", "year": "2027" } } } }`,
      },
      { name: 'Transaction Status', method: 'GET', path: '/pg/v1/status/{{v1_merchant_transaction_id}}', v1: true, fields: [{ key: 'v1_merchant_transaction_id', label: 'merchantTransactionId' }] },
    ],
  },

  {
    id: 'autopay-standard',
    name: 'Autopay (Standard Checkout)',
    blurb: 'Subscription setup + notify/redeem via /checkout/v2/subscriptions.',
    requests: [
      {
        name: 'Setup Subscription',
        method: 'POST',
        path: '/checkout/v2/pay',
        fields: [
          { key: 'merchant_order_id', label: 'merchantOrderId', gen: 'ORDER' },
          { key: 'merchant_subscription_id', label: 'merchantSubscriptionId', gen: 'SUB' },
          { key: 'amount', label: 'amount (paise)', default: '200' },
          { key: 'max_amount', label: 'maxAmount (paise)', default: '20000000' },
          { key: 'frequency', label: 'frequency', default: 'MONTHLY' },
          { key: 'redirect_url', label: 'redirectUrl', default: '' },
        ],
        body: `{
  "merchantOrderId": "{{merchant_order_id}}",
  "amount": {{amount}},
  "paymentFlow": {
    "type": "SUBSCRIPTION_SETUP",
    "merchantSubscriptionId": "{{merchant_subscription_id}}",
    "authWorkflowType": "TRANSACTION",
    "amountType": "FIXED",
    "maxAmount": {{max_amount}},
    "frequency": "{{frequency}}",
    "merchantUrls": { "redirectUrl": "{{redirect_url}}" }
  }
}`,
        opensRedirect: true,
      },
      {
        name: 'Notify Redemption',
        method: 'POST',
        path: '/checkout/v2/subscriptions/notify',
        fields: [
          { key: 'redemption_order_id', label: 'merchantOrderId', gen: 'REDEEM' },
          { key: 'merchant_subscription_id', label: 'merchantSubscriptionId' },
          { key: 'redemption_amount', label: 'amount (paise)', default: '100' },
        ],
        body: `{
  "merchantOrderId": "{{redemption_order_id}}",
  "amount": {{redemption_amount}},
  "paymentFlow": {
    "type": "SUBSCRIPTION_CHECKOUT_REDEMPTION",
    "merchantSubscriptionId": "{{merchant_subscription_id}}",
    "redemptionRetryStrategy": "STANDARD",
    "autoDebit": false
  }
}`,
      },
      {
        name: 'Execute Redemption',
        method: 'POST',
        path: '/checkout/v2/subscriptions/redeem',
        fields: [{ key: 'redemption_order_id', label: 'merchantOrderId' }],
        body: `{ "merchantOrderId": "{{redemption_order_id}}" }`,
      },
      {
        name: 'Subscription Status',
        method: 'GET',
        path: '/checkout/v2/subscriptions/{{merchant_subscription_id}}/status',
        query: { details: 'true' },
        fields: [{ key: 'merchant_subscription_id', label: 'merchantSubscriptionId' }],
      },
      {
        name: 'Cancel Subscription',
        method: 'POST',
        path: '/checkout/v2/subscriptions/{{merchant_subscription_id}}/cancel',
        fields: [{ key: 'merchant_subscription_id', label: 'merchantSubscriptionId' }],
        body: `{}`,
      },
    ],
  },

  {
    id: 'autopay-custom',
    name: 'Autopay (Custom Checkout)',
    blurb: 'Subscription setup via /subscriptions/v2 with UPI Intent (own UI).',
    requests: [
      {
        name: 'Setup (UPI Intent)',
        method: 'POST',
        path: '/subscriptions/v2/setup',
        fields: [
          { key: 'merchant_order_id', label: 'merchantOrderId', gen: 'ORDER' },
          { key: 'merchant_subscription_id', label: 'merchantSubscriptionId', gen: 'SUB' },
          { key: 'amount', label: 'amount (paise)', default: '200' },
          { key: 'max_amount', label: 'maxAmount (paise)', default: '20000000' },
          { key: 'frequency', label: 'frequency', default: 'MONTHLY' },
          { key: 'target_app', label: 'targetApp', default: 'com.phonepe.app' },
          { key: 'device_os', label: 'deviceOS', default: 'ANDROID' },
        ],
        body: `{
  "merchantOrderId": "{{merchant_order_id}}",
  "amount": {{amount}},
  "paymentFlow": {
    "type": "SUBSCRIPTION_SETUP",
    "merchantSubscriptionId": "{{merchant_subscription_id}}",
    "authWorkflowType": "TRANSACTION",
    "amountType": "FIXED",
    "maxAmount": {{max_amount}},
    "frequency": "{{frequency}}",
    "paymentMode": { "type": "UPI_INTENT", "targetApp": "{{target_app}}" }
  },
  "deviceContext": { "deviceOS": "{{device_os}}" }
}`,
      },
      {
        name: 'Order Status',
        method: 'GET',
        path: '/subscriptions/v2/order/{{merchant_order_id}}/status',
        query: { details: 'true' },
        fields: [{ key: 'merchant_order_id', label: 'merchantOrderId' }],
      },
      {
        name: 'Redeem',
        method: 'POST',
        path: '/subscriptions/v2/redeem',
        fields: [
          { key: 'redemption_order_id', label: 'merchantOrderId', gen: 'REDEEM' },
          { key: 'merchant_subscription_id', label: 'merchantSubscriptionId' },
          { key: 'redemption_amount', label: 'amount (paise)', default: '100' },
        ],
        body: `{
  "merchantOrderId": "{{redemption_order_id}}",
  "amount": {{redemption_amount}},
  "paymentFlow": {
    "type": "SUBSCRIPTION_REDEMPTION",
    "merchantSubscriptionId": "{{merchant_subscription_id}}",
    "autoDebit": true
  }
}`,
      },
    ],
  },

  {
    id: 'emandate',
    name: 'eNACH eMandate',
    blurb: 'Bank-account mandate setup + redemption via /subscriptions/v2.',
    requests: [
      {
        name: 'Setup Mandate',
        method: 'POST',
        path: '/subscriptions/v2/setup',
        fields: [
          { key: 'merchant_order_id', label: 'merchantOrderId', gen: 'ORDER' },
          { key: 'merchant_subscription_id', label: 'merchantSubscriptionId', gen: 'SUB' },
          { key: 'amount', label: 'amount (paise)', default: '200' },
          { key: 'max_amount', label: 'maxAmount (paise)', default: '20000000' },
          { key: 'account_number', label: 'accountNumber', default: 'XXXXXXXX0223' },
          { key: 'ifsc', label: 'ifsc', default: 'HDFC0000523' },
        ],
        body: `{
  "merchantOrderId": "{{merchant_order_id}}",
  "amount": {{amount}},
  "paymentFlow": {
    "type": "SUBSCRIPTION_SETUP",
    "merchantSubscriptionId": "{{merchant_subscription_id}}",
    "authWorkflowType": "TRANSACTION",
    "amountType": "FIXED",
    "maxAmount": {{max_amount}},
    "frequency": "MONTHLY",
    "paymentMode": { "type": "NET_BANKING" }
  },
  "constraints": [ { "type": "ACCOUNT", "accountNumber": "{{account_number}}", "ifsc": "{{ifsc}}" } ]
}`,
      },
      {
        name: 'Subscription Status',
        method: 'GET',
        path: '/subscriptions/v2/{{merchant_subscription_id}}/status',
        query: { details: 'true' },
        fields: [{ key: 'merchant_subscription_id', label: 'merchantSubscriptionId' }],
      },
    ],
  },

  {
    id: 'one-time-mandate',
    name: 'One Time Mandate (OTM)',
    blurb: 'Hold now, capture later. delayedCapture = true.',
    requests: [
      {
        name: 'Pay (Hold)',
        method: 'POST',
        path: '/payments/v2/pay',
        fields: [
          { key: 'merchant_order_id', label: 'merchantOrderId', gen: 'ORDER' },
          { key: 'otm_amount', label: 'amount (paise)', default: '10000' },
          { key: 'target_app', label: 'targetApp', default: 'com.phonepe.app' },
          { key: 'device_os', label: 'deviceOS', default: 'ANDROID' },
        ],
        body: `{
  "merchantOrderId": "{{merchant_order_id}}",
  "amount": {{otm_amount}},
  "paymentFlow": { "type": "PG", "delayedCapture": true, "paymentMode": { "type": "UPI_INTENT", "targetApp": "{{target_app}}" } },
  "deviceContext": { "deviceOS": "{{device_os}}" }
}`,
      },
      {
        name: 'Capture',
        method: 'POST',
        path: '/payments/v2/capture',
        fields: [
          { key: 'merchant_order_id', label: 'merchantOrderId' },
          { key: 'otm_capture_amount', label: 'amount (paise)', default: '10000' },
        ],
        body: `{ "merchantOrderId": "{{merchant_order_id}}", "amount": {{otm_capture_amount}} }`,
      },
      {
        name: 'Cancel',
        method: 'POST',
        path: '/payments/v2/{{merchant_order_id}}/cancel',
        fields: [{ key: 'merchant_order_id', label: 'merchantOrderId' }],
        body: `{}`,
      },
      {
        name: 'Order Status',
        method: 'GET',
        path: '/payments/v2/order/{{merchant_order_id}}/status',
        query: { details: 'true' },
        fields: [{ key: 'merchant_order_id', label: 'merchantOrderId' }],
      },
    ],
  },

  {
    id: 'payment-links',
    name: 'Payment Links',
    blurb: 'Create a shareable payment link, notify, check status, cancel.',
    requests: [
      {
        name: 'Create Payment Link',
        method: 'POST',
        path: '/paylinks/v1/pay',
        fields: [
          { key: 'merchant_order_id', label: 'merchantOrderId', gen: 'ORDER' },
          { key: 'paylink_amount', label: 'amount (paise)', default: '10000' },
          { key: 'customer_name', label: 'name', default: 'Arjun' },
          { key: 'customer_phone', label: 'phoneNumber', default: '9999999999' },
          { key: 'customer_email', label: 'email', default: 'arjun@example.com' },
        ],
        body: `{
  "merchantOrderId": "{{merchant_order_id}}",
  "description": "Test payment link",
  "amount": {{paylink_amount}},
  "paymentFlow": {
    "type": "PAYLINK",
    "customerDetails": { "name": "{{customer_name}}", "phoneNumber": "{{customer_phone}}", "email": "{{customer_email}}" },
    "notificationChannels": ["SMS", "EMAIL"]
  }
}`,
      },
      {
        name: 'Link Status',
        method: 'GET',
        path: '/paylinks/v1/{{merchant_order_id}}/status',
        query: { details: 'true' },
        fields: [{ key: 'merchant_order_id', label: 'merchantOrderId' }],
      },
      {
        name: 'Cancel Link',
        method: 'POST',
        path: '/paylinks/v1/{{merchant_order_id}}/cancel',
        fields: [{ key: 'merchant_order_id', label: 'merchantOrderId' }],
        body: `{}`,
      },
    ],
  },

  {
    id: 'tpv-standard-checkout',
    name: 'TPV Standard Checkout',
    blurb: 'Standard Checkout restricted to an allowed bank account (constraints).',
    requests: [
      {
        name: 'Website Checkout',
        method: 'POST',
        path: '/checkout/v2/pay',
        fields: [
          { key: 'merchant_order_id', label: 'merchantOrderId', gen: 'ORDER' },
          { key: 'amount', label: 'amount (paise)', default: '10000' },
          { key: 'tpv_ifsc', label: 'ifsc', default: 'AABD0000011' },
          { key: 'tpv_account_number', label: 'accountNumber', default: '36950788843' },
          { key: 'redirect_url', label: 'redirectUrl', default: '' },
        ],
        body: `{
  "merchantOrderId": "{{merchant_order_id}}",
  "amount": {{amount}},
  "paymentFlow": { "type": "PG_CHECKOUT", "merchantUrls": { "redirectUrl": "{{redirect_url}}" } },
  "constraints": [ { "type": "ACCOUNT", "ifsc": "{{tpv_ifsc}}", "accountNumber": "{{tpv_account_number}}" } ]
}`,
        opensRedirect: true,
      },
      {
        name: 'Order Status',
        method: 'GET',
        path: '/checkout/v2/order/{{merchant_order_id}}/status',
        query: { details: 'true' },
        fields: [{ key: 'merchant_order_id', label: 'merchantOrderId' }],
      },
    ],
  },

  {
    id: 'autopay-tpv',
    name: 'Autopay with TPV',
    blurb: 'UPI Autopay mandate restricted to an allowed bank account.',
    requests: [
      {
        name: 'Setup (UPI Intent)',
        method: 'POST',
        path: '/subscriptions/v2/setup',
        fields: [
          { key: 'merchant_order_id', label: 'merchantOrderId', gen: 'ORDER' },
          { key: 'merchant_subscription_id', label: 'merchantSubscriptionId', gen: 'SUB' },
          { key: 'amount', label: 'amount (paise)', default: '200' },
          { key: 'max_amount', label: 'maxAmount (paise)', default: '20000000' },
          { key: 'account_number', label: 'accountNumber', default: 'XXXXXXXX0223' },
          { key: 'ifsc', label: 'ifsc', default: 'HDFC0000523' },
          { key: 'target_app', label: 'targetApp', default: 'com.phonepe.app' },
          { key: 'device_os', label: 'deviceOS', default: 'ANDROID' },
        ],
        body: `{
  "merchantOrderId": "{{merchant_order_id}}",
  "amount": {{amount}},
  "paymentFlow": {
    "type": "SUBSCRIPTION_SETUP",
    "merchantSubscriptionId": "{{merchant_subscription_id}}",
    "authWorkflowType": "TRANSACTION",
    "amountType": "FIXED",
    "maxAmount": {{max_amount}},
    "frequency": "MONTHLY",
    "paymentMode": { "type": "UPI_INTENT", "targetApp": "{{target_app}}" }
  },
  "constraints": [ { "type": "ACCOUNT", "accountNumber": "{{account_number}}", "ifsc": "{{ifsc}}" } ],
  "deviceContext": { "deviceOS": "{{device_os}}" }
}`,
      },
      {
        name: 'Subscription Status',
        method: 'GET',
        path: '/subscriptions/v2/{{merchant_subscription_id}}/status',
        query: { details: 'true' },
        fields: [{ key: 'merchant_subscription_id', label: 'merchantSubscriptionId' }],
      },
    ],
  },

  {
    id: 'native-otp',
    name: 'Native OTP',
    blurb: 'Submit / resend OTP for an in-progress card payment.',
    requests: [
      {
        name: 'Submit OTP',
        method: 'POST',
        path: '/payments/v2/native-otp/submit',
        fields: [
          { key: 'merchant_order_id', label: 'merchantOrderId', default: 'ORDER_ID_HERE' },
          { key: 'otp', label: 'otp', default: '123456' },
        ],
        body: `{ "merchantOrderId": "{{merchant_order_id}}", "otp": "{{otp}}" }`,
      },
      {
        name: 'Resend OTP',
        method: 'POST',
        path: '/payments/v2/native-otp/resend',
        fields: [{ key: 'merchant_order_id', label: 'merchantOrderId', default: 'ORDER_ID_HERE' }],
        body: `{ "merchantOrderId": "{{merchant_order_id}}" }`,
      },
    ],
  },

  {
    id: 'paylinks-autopay',
    name: 'Payment Links via Autopay',
    blurb: 'Set up an Autopay mandate through a payment link, then redeem.',
    requests: [
      {
        name: 'Setup Subscription (Paylink)',
        method: 'POST',
        path: '/paylinks/v1/pay',
        fields: [
          { key: 'merchant_order_id', label: 'merchantOrderId', gen: 'ORDER' },
          { key: 'merchant_subscription_id', label: 'merchantSubscriptionId', gen: 'SUB' },
          { key: 'paylink_amount', label: 'amount (paise)', default: '200' },
          { key: 'max_amount', label: 'maxAmount (paise)', default: '1500000' },
          { key: 'customer_name', label: 'name', default: 'Arjun' },
          { key: 'customer_phone', label: 'phoneNumber', default: '9999999999' },
          { key: 'customer_email', label: 'email', default: 'arjun@example.com' },
        ],
        body: `{
  "merchantOrderId": "{{merchant_order_id}}",
  "description": "Autopay mandate setup",
  "currency": "INR",
  "amount": {{paylink_amount}},
  "paymentFlow": {
    "type": "SUBSCRIPTION_PAYLINK_SETUP",
    "customerDetails": { "name": "{{customer_name}}", "phoneNumber": "{{customer_phone}}", "email": "{{customer_email}}" },
    "notificationChannels": ["SMS", "EMAIL"],
    "subscriptionDetails": {
      "subscriptionType": "RECURRING",
      "merchantSubscriptionId": "{{merchant_subscription_id}}",
      "authWorkflowType": "TRANSACTION",
      "amountType": "FIXED",
      "maxAmount": {{max_amount}},
      "productType": "UPI_MANDATE",
      "frequency": "MONTHLY"
    }
  }
}`,
      },
      {
        name: 'Notify Redemption',
        method: 'POST',
        path: '/checkout/v2/subscriptions/notify',
        fields: [
          { key: 'redemption_order_id', label: 'merchantOrderId', gen: 'REDEEM' },
          { key: 'merchant_subscription_id', label: 'merchantSubscriptionId' },
          { key: 'redemption_amount', label: 'amount (paise)', default: '100' },
        ],
        body: `{
  "merchantOrderId": "{{redemption_order_id}}",
  "amount": {{redemption_amount}},
  "paymentFlow": {
    "type": "SUBSCRIPTION_CHECKOUT_REDEMPTION",
    "merchantSubscriptionId": "{{merchant_subscription_id}}",
    "redemptionRetryStrategy": "STANDARD",
    "autoDebit": false
  }
}`,
      },
      {
        name: 'Execute Redemption',
        method: 'POST',
        path: '/checkout/v2/subscriptions/redeem',
        fields: [{ key: 'redemption_order_id', label: 'merchantOrderId' }],
        body: `{ "merchantOrderId": "{{redemption_order_id}}" }`,
      },
    ],
  },

  {
    id: 'settlement',
    name: 'Settlement & Split',
    blurb: 'Settlement IDs, status, transactions, and split-settlement validation.',
    requests: [
      {
        name: 'Date Range Settlement IDs',
        method: 'GET',
        path: '/settlements/v1/range',
        query: { from: '{{settlement_from}}', to: '{{settlement_to}}', limit: '20', offset: '0' },
        fields: [
          { key: 'settlement_from', label: 'from (epoch ms)', dyn: 'from30d' },
          { key: 'settlement_to', label: 'to (epoch ms)', dyn: 'now' },
        ],
      },
      {
        name: 'Settlement Status',
        method: 'GET',
        path: '/settlements/v1/{{settlement_id}}/status',
        fields: [{ key: 'settlement_id', label: 'settlementId', default: 'SETTLEMENT_ID_HERE' }],
      },
      {
        name: 'Settlement Transactions',
        method: 'GET',
        path: '/settlements/v1/{{settlement_id}}/transactions',
        query: { limit: '20', offset: '0' },
        fields: [{ key: 'settlement_id', label: 'settlementId', default: 'SETTLEMENT_ID_HERE' }],
      },
      {
        name: 'Linked Accounts (Split)',
        method: 'GET',
        path: '/settlements/v1/linked-accounts',
        fields: [],
      },
      {
        name: 'Split Validation',
        method: 'POST',
        path: '/settlements/v1/split-settlement/validate',
        fields: [
          { key: 'amount', label: 'totalAmount (paise)', default: '10000' },
          { key: 'split_account_id_1', label: 'accountId 1', default: 'ACCOUNT_ID_1' },
          { key: 'split_value_1', label: 'value 1', default: '6000' },
          { key: 'split_account_id_2', label: 'accountId 2', default: 'ACCOUNT_ID_2' },
          { key: 'split_value_2', label: 'value 2', default: '4000' },
        ],
        body: `{
  "totalAmount": {{amount}},
  "type": "ABSOLUTE",
  "accountsSplit": [
    { "accountId": "{{split_account_id_1}}", "value": {{split_value_1}} },
    { "accountId": "{{split_account_id_2}}", "value": {{split_value_2}} }
  ]
}`,
      },
    ],
  },

  {
    id: 'chargeback',
    name: 'Chargeback / Disputes',
    blurb: 'Fetch, list, accept, and contest disputes.',
    requests: [
      {
        name: 'Fetch Dispute',
        method: 'GET',
        path: '/v1/disputes/{{dispute_id}}',
        fields: [{ key: 'dispute_id', label: 'disputeId', default: 'DISPUTE_ID_HERE' }],
      },
      {
        name: 'Fetch List',
        method: 'GET',
        path: '/v1/disputes',
        query: { from: '{{settlement_from}}', to: '{{settlement_to}}', offset: '0', limit: '10', status: '{{dispute_status}}' },
        fields: [
          { key: 'settlement_from', label: 'from (epoch ms)', dyn: 'from30d' },
          { key: 'settlement_to', label: 'to (epoch ms)', dyn: 'now' },
          { key: 'dispute_status', label: 'status', default: 'ACTION_REQUIRED' },
        ],
      },
      {
        name: 'Accept Dispute',
        method: 'POST',
        path: '/v1/disputes/{{dispute_id}}/accept',
        fields: [{ key: 'dispute_id', label: 'disputeId', default: 'DISPUTE_ID_HERE' }],
        body: '',
      },
      {
        name: 'Contest Dispute',
        method: 'POST',
        path: '/v1/disputes/{{dispute_id}}/contest',
        fields: [
          { key: 'dispute_id', label: 'disputeId', default: 'DISPUTE_ID_HERE' },
          { key: 'contest_type', label: 'type', default: 'FULL_CONTEST' },
          { key: 'contest_amount', label: 'contestAmount (paise)', default: '500' },
        ],
        body: `{ "type": "{{contest_type}}", "contestAmount": {{contest_amount}} }`,
      },
    ],
  },

  {
    id: 'health',
    name: 'PG Health Check',
    blurb: 'Real-time UP/DOWN status of payment flows and instruments.',
    requests: [
      {
        name: 'Health Check',
        method: 'GET',
        base: 'health',
        path: '/v3/health',
        fields: [],
      },
    ],
  },

  {
    id: 'aggregators',
    name: 'API for Aggregators',
    blurb: 'Sub-merchant onboarding using X-VERIFY checksum auth.',
    special: 'aggregators',
  },
];
