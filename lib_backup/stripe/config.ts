// lib/stripe/config.ts

import Stripe from 'stripe';

// Initialize Stripe client
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-10-28.acacia',
  typescript: true,
  appInfo: {
    name: 'OnlyWorks',
    version: '1.0.0',
    url: process.env.NEXT_PUBLIC_APP_URL,
  },
});

// Stripe configuration
export const STRIPE_CONFIG = {
  // Public keys
  publishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!,
  
  // Webhook configuration
  webhookSecret: process.env.STRIPE_WEBHOOK_SECRET!,
  webhookEndpoint: `${process.env.NEXT_PUBLIC_APP_URL}/api/subscription/webhook`,
  
  // Customer portal configuration
  portalConfiguration: {
    business_profile: {
      headline: 'OnlyWorks - Manage Your Subscription',
      privacy_policy_url: `${process.env.NEXT_PUBLIC_APP_URL}/privacy`,
      terms_of_service_url: `${process.env.NEXT_PUBLIC_APP_URL}/terms`,
    },
    features: {
      customer_update: {
        allowed_updates: ['email', 'name', 'address', 'phone', 'tax_id'],
        enabled: true,
      },
      invoice_history: {
        enabled: true,
      },
      payment_method_update: {
        enabled: true,
      },
      subscription_cancel: {
        enabled: true,
        mode: 'at_period_end',
        cancellation_reason: {
          enabled: true,
          options: [
            'too_expensive',
            'missing_features',
            'switched_service',
            'unused',
            'other',
          ],
        },
      },
      subscription_pause: {
        enabled: false,
      },
      subscription_update: {
        enabled: true,
        default_allowed_updates: ['price', 'quantity', 'promotion_code'],
        proration_behavior: 'create_prorations',
      },
    },
  },
  
  // Tax configuration
  tax: {
    automatic_tax: {
      enabled: true,
    },
    tax_id_collection: {
      enabled: true,
    },
  },
  
  // Payment methods
  payment_method_types: [
    'card',
    'us_bank_account',
    'sepa_debit',
    'bacs_debit',
  ],
  
  // Trial configuration
  trial: {
    defaultDays: 14,
    requirePaymentMethod: false,
    endBehavior: 'cancel',
  },
  
  // Currency settings
  currency: {
    default: 'usd',
    supported: ['usd', 'eur', 'gbp', 'cad', 'aud'],
  },
  
  // Retry configuration
  retry: {
    maxAttempts: 3,
    backoffMultiplier: 2,
    initialDelay: 1000,
  },
};

// Pricing plans configuration
export const PRICING_PLANS = {
  FREE: {
    id: 'free',
    name: 'Free',
    description: 'Get started with basic productivity tracking',
    price: {
      monthly: 0,
      yearly: 0,
    },
    features: [
      '5 hours tracking per day',
      'Basic productivity insights',
      '7-day history',
      'Manual screenshots',
      'Basic reports',
      'Email support',
    ],
    limits: {
      dailyHours: 5,
      historyDays: 7,
      screenshots: 100,
      reports: 5,
      teamMembers: 1,
      storage: 1, // GB
      apiCalls: 100,
    },
    highlighted: false,
  },
  PRO: {
    id: 'pro',
    name: 'Pro',
    description: 'Perfect for professionals and freelancers',
    price: {
      monthly: 19,
      yearly: 190, // ~17% discount
    },
    stripePriceIds: {
      monthly: process.env.STRIPE_PRO_MONTHLY_PRICE_ID!,
      yearly: process.env.STRIPE_PRO_YEARLY_PRICE_ID!,
    },
    features: [
      'Unlimited tracking',
      'Advanced analytics & insights',
      '90-day history',
      'Automatic screenshots',
      'AI-powered task suggestions',
      'Custom reports & exports',
      'API access',
      'Priority email support',
      'Integrations (Slack, Discord)',
      'Goal tracking',
    ],
    limits: {
      dailyHours: -1, // unlimited
      historyDays: 90,
      screenshots: -1,
      reports: -1,
      teamMembers: 1,
      storage: 10,
      apiCalls: 10000,
    },
    highlighted: true,
  },
  TEAM: {
    id: 'team',
    name: 'Team',
    description: 'Collaborate and track team productivity',
    price: {
      monthly: 39,
      yearly: 390, // ~17% discount
    },
    stripePriceIds: {
      monthly: process.env.STRIPE_TEAM_MONTHLY_PRICE_ID!,
      yearly: process.env.STRIPE_TEAM_YEARLY_PRICE_ID!,
    },
    features: [
      'Everything in Pro',
      'Up to 50 team members',
      'Team dashboard & analytics',
      'User management & roles',
      '1-year history',
      'Advanced security features',
      'Custom integrations',
      'Priority phone & email support',
      'Training sessions',
      'Admin controls',
      'Audit logs',
      'SSO (SAML)',
    ],
    limits: {
      dailyHours: -1,
      historyDays: 365,
      screenshots: -1,
      reports: -1,
      teamMembers: 50,
      storage: 100,
      apiCalls: 100000,
    },
    highlighted: false,
  },
  ENTERPRISE: {
    id: 'enterprise',
    name: 'Enterprise',
    description: 'Custom solutions for large organizations',
    price: {
      custom: true,
    },
    features: [
      'Everything in Team',
      'Unlimited team members',
      'Unlimited history',
      'Custom contracts & SLA',
      'Dedicated account manager',
      'On-premise deployment option',
      '24/7 phone support',
      'Custom training & onboarding',
      'Advanced API access',
      'Custom features development',
      'HIPAA/SOC2 compliance',
      'Data residency options',
    ],
    limits: {
      dailyHours: -1,
      historyDays: -1,
      screenshots: -1,
      reports: -1,
      teamMembers: -1,
      storage: -1,
      apiCalls: -1,
    },
    highlighted: false,
  },
};

// Stripe helper functions

/**
 * Create a Stripe checkout session
 */
export async function createCheckoutSession({
  priceId,
  customerId,
  successUrl,
  cancelUrl,
  metadata = {},
  allowPromotionCodes = true,
  trialPeriodDays,
}: {
  priceId: string;
  customerId?: string;
  successUrl: string;
  cancelUrl: string;
  metadata?: Record<string, string>;
  allowPromotionCodes?: boolean;
  trialPeriodDays?: number;
}) {
  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    mode: 'subscription',
    payment_method_types: STRIPE_CONFIG.payment_method_types as Stripe.Checkout.SessionCreateParams.PaymentMethodType[],
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata,
    allow_promotion_codes: allowPromotionCodes,
    billing_address_collection: 'required',
    automatic_tax: STRIPE_CONFIG.tax.automatic_tax,
    tax_id_collection: STRIPE_CONFIG.tax.tax_id_collection,
    customer_update: {
      address: 'auto',
      name: 'auto',
    },
    phone_number_collection: {
      enabled: true,
    },
    consent_collection: {
      terms_of_service: 'required',
    },
  };

  if (customerId) {
    sessionParams.customer = customerId;
  } else {
    sessionParams.customer_creation = 'always';
  }

  if (trialPeriodDays) {
    sessionParams.subscription_data = {
      trial_period_days: trialPeriodDays,
      trial_settings: {
        end_behavior: {
          missing_payment_method: STRIPE_CONFIG.trial.endBehavior as 'cancel' | 'create_invoice' | 'pause',
        },
      },
    };
  }

  return await stripe.checkout.sessions.create(sessionParams);
}

/**
 * Create a customer portal session
 */
export async function createPortalSession({
  customerId,
  returnUrl,
}: {
  customerId: string;
  returnUrl: string;
}) {
  return await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  });
}

/**
 * Get or create a Stripe customer
 */
export async function getOrCreateCustomer({
  email,
  name,
  userId,
  metadata = {},
}: {
  email: string;
  name?: string;
  userId: string;
  metadata?: Record<string, string>;
}) {
  // Search for existing customer
  const existingCustomers = await stripe.customers.list({
    email,
    limit: 1,
  });

  if (existingCustomers.data.length > 0) {
    const customer = existingCustomers.data[0];
    
    // Update metadata if needed
    if (customer.metadata.user_id !== userId) {
      await stripe.customers.update(customer.id, {
        metadata: {
          ...customer.metadata,
          ...metadata,
          user_id: userId,
        },
      });
    }
    
    return customer;
  }

  // Create new customer
  return await stripe.customers.create({
    email,
    name,
    metadata: {
      ...metadata,
      user_id: userId,
    },
  });
}

/**
 * Cancel a subscription
 */
export async function cancelSubscription(
  subscriptionId: string,
  immediately = false
) {
  if (immediately) {
    return await stripe.subscriptions.cancel(subscriptionId);
  } else {
    return await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true,
    });
  }
}

/**
 * Resume a cancelled subscription
 */
export async function resumeSubscription(subscriptionId: string) {
  return await stripe.subscriptions.update(subscriptionId, {
    cancel_at_period_end: false,
  });
}

/**
 * Update subscription
 */
export async function updateSubscription({
  subscriptionId,
  priceId,
  quantity,
  prorationBehavior = 'create_prorations',
}: {
  subscriptionId: string;
  priceId?: string;
  quantity?: number;
  prorationBehavior?: Stripe.SubscriptionUpdateParams.ProrationBehavior;
}) {
  const updateParams: Stripe.SubscriptionUpdateParams = {
    proration_behavior: prorationBehavior,
  };

  if (priceId) {
    // Get current subscription
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    
    updateParams.items = [
      {
        id: subscription.items.data[0].id,
        price: priceId,
        quantity: quantity || subscription.items.data[0].quantity,
      },
    ];
  } else if (quantity) {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    updateParams.items = [
      {
        id: subscription.items.data[0].id,
        quantity,
      },
    ];
  }

  return await stripe.subscriptions.update(subscriptionId, updateParams);
}

/**
 * Get subscription by ID
 */
export async function getSubscription(subscriptionId: string) {
  return await stripe.subscriptions.retrieve(subscriptionId, {
    expand: ['default_payment_method', 'latest_invoice'],
  });
}

/**
 * List customer's subscriptions
 */
export async function listSubscriptions(customerId: string) {
  return await stripe.subscriptions.list({
    customer: customerId,
    expand: ['data.default_payment_method'],
  });
}

/**
 * Get upcoming invoice
 */
export async function getUpcomingInvoice(
  customerId: string,
  subscriptionId?: string
) {
  const params: Stripe.InvoiceRetrieveUpcomingParams = {
    customer: customerId,
  };

  if (subscriptionId) {
    params.subscription = subscriptionId;
  }

  return await stripe.invoices.retrieveUpcoming(params);
}

/**
 * List invoices
 */
export async function listInvoices(customerId: string, limit = 10) {
  return await stripe.invoices.list({
    customer: customerId,
    limit,
    expand: ['data.charge'],
  });
}

/**
 * Create a usage record (for metered billing)
 */
export async function createUsageRecord({
  subscriptionItemId,
  quantity,
  timestamp,
  action = 'increment',
}: {
  subscriptionItemId: string;
  quantity: number;
  timestamp?: number;
  action?: 'increment' | 'set';
}) {
  return await stripe.subscriptionItems.createUsageRecord(
    subscriptionItemId,
    {
      quantity,
      timestamp: timestamp || Math.floor(Date.now() / 1000),
      action,
    }
  );
}

/**
 * Apply coupon to subscription
 */
export async function applyCoupon(
  subscriptionId: string,
  couponId: string
) {
  return await stripe.subscriptions.update(subscriptionId, {
    coupon: couponId,
  });
}

/**
 * Create a coupon
 */
export async function createCoupon({
  percentOff,
  amountOff,
  duration,
  durationInMonths,
  currency = 'usd',
  name,
  code,
}: {
  percentOff?: number;
  amountOff?: number;
  duration: 'forever' | 'once' | 'repeating';
  durationInMonths?: number;
  currency?: string;
  name?: string;
  code?: string;
}) {
  const couponParams: Stripe.CouponCreateParams = {
    duration,
    name,
    id: code,
  };

  if (percentOff) {
    couponParams.percent_off = percentOff;
  } else if (amountOff) {
    couponParams.amount_off = amountOff;
    couponParams.currency = currency;
  }

  if (duration === 'repeating' && durationInMonths) {
    couponParams.duration_in_months = durationInMonths;
  }

  return await stripe.coupons.create(couponParams);
}

/**
 * Validate webhook signature
 */
export function validateWebhookSignature(
  payload: string | Buffer,
  signature: string
): Stripe.Event {
  return stripe.webhooks.constructEvent(
    payload,
    signature,
    STRIPE_CONFIG.webhookSecret
  );
}

/**
 * Get price details
 */
export async function getPrice(priceId: string) {
  return await stripe.prices.retrieve(priceId, {
    expand: ['product'],
  });
}

/**
 * Format amount for display
 */
export function formatAmount(
  amount: number,
  currency: string = 'usd'
): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount / 100);
}

/**
 * Get plan ID from price ID
 */
export function getPlanFromPriceId(priceId: string): string {
  for (const plan of Object.values(PRICING_PLANS)) {
    if ('stripePriceIds' in plan) {
      const priceIds = plan.stripePriceIds as any;
      if (priceIds.monthly === priceId || priceIds.yearly === priceId) {
        return plan.id;
      }
    }
  }
  return 'free';
}

/**
 * Get price ID from plan and interval
 */
export function getPriceId(
  planId: string,
  interval: 'monthly' | 'yearly'
): string | null {
  const plan = PRICING_PLANS[planId.toUpperCase() as keyof typeof PRICING_PLANS];
  
  if (!plan || !('stripePriceIds' in plan)) {
    return null;
  }
  
  return (plan.stripePriceIds as any)[interval];
}

/**
 * Calculate discount percentage
 */
export function calculateDiscount(
  monthlyPrice: number,
  yearlyPrice: number
): number {
  const yearlyMonthly = yearlyPrice / 12;
  const discount = ((monthlyPrice - yearlyMonthly) / monthlyPrice) * 100;
  return Math.round(discount);
}

// Error handling
export class StripeError extends Error {
  constructor(
    message: string,
    public code?: string,
    public statusCode?: number
  ) {
    super(message);
    this.name = 'StripeError';
  }
}

export function handleStripeError(error: any): never {
  if (error.type === 'StripeCardError') {
    throw new StripeError(error.message, error.code, 400);
  } else if (error.type === 'StripeInvalidRequestError') {
    throw new StripeError('Invalid request to payment provider', error.code, 400);
  } else if (error.type === 'StripeAPIError') {
    throw new StripeError('Payment provider error', error.code, 500);
  } else if (error.type === 'StripeConnectionError') {
    throw new StripeError('Network error with payment provider', error.code, 502);
  } else if (error.type === 'StripeAuthenticationError') {
    throw new StripeError('Authentication with payment provider failed', error.code, 401);
  } else {
    throw new StripeError('An unexpected error occurred', 'unknown_error', 500);
  }
}

// Export types
export type PlanId = keyof typeof PRICING_PLANS;
export type Plan = typeof PRICING_PLANS[PlanId];
export type PricingInterval = 'monthly' | 'yearly';