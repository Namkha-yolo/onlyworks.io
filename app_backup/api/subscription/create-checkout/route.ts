// app/api/subscription/create-checkout/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import Stripe from 'stripe';
import { z } from 'zod';

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-10-28.acacia',
  typescript: true,
});

// Validation schema
const createCheckoutSchema = z.object({
  priceId: z.string().min(1, 'Price ID is required'),
  quantity: z.number().min(1).max(100).default(1),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
  metadata: z.record(z.any()).optional(),
  couponCode: z.string().optional(),
  billingCycle: z.enum(['monthly', 'yearly']).optional(),
});

// Pricing configuration
const PRICING_PLANS = {
  free: {
    name: 'Free',
    features: [
      '5 hours tracking/day',
      'Basic productivity insights',
      '7-day history',
      'Manual screenshots',
    ],
    limits: {
      dailyHours: 5,
      historyDays: 7,
      screenshots: 100,
    },
  },
  pro: {
    monthly: process.env.STRIPE_PRO_MONTHLY_PRICE_ID,
    yearly: process.env.STRIPE_PRO_YEARLY_PRICE_ID,
    name: 'Pro',
    features: [
      'Unlimited tracking',
      'Advanced analytics',
      '90-day history',
      'Automatic screenshots',
      'AI-powered insights',
      'Custom reports',
      'API access',
    ],
    limits: {
      dailyHours: -1, // unlimited
      historyDays: 90,
      screenshots: -1,
    },
  },
  team: {
    monthly: process.env.STRIPE_TEAM_MONTHLY_PRICE_ID,
    yearly: process.env.STRIPE_TEAM_YEARLY_PRICE_ID,
    name: 'Team',
    features: [
      'Everything in Pro',
      'Team dashboard',
      'User management',
      '1-year history',
      'Priority support',
      'Custom integrations',
      'Advanced security',
    ],
    limits: {
      dailyHours: -1,
      historyDays: 365,
      screenshots: -1,
      teamMembers: 50,
    },
  },
  enterprise: {
    custom: true,
    name: 'Enterprise',
    features: [
      'Everything in Team',
      'Unlimited team members',
      'Unlimited history',
      'Custom contracts',
      'Dedicated support',
      'On-premise option',
      'SLA guarantee',
    ],
  },
};

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'UNAUTHORIZED', 
            message: 'Authentication required' 
          } 
        },
        { status: 401 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const validationResult = createCheckoutSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'VALIDATION_ERROR', 
            message: 'Invalid request data',
            details: validationResult.error.errors 
          } 
        },
        { status: 400 }
      );
    }

    const { 
      priceId, 
      quantity, 
      metadata, 
      couponCode,
      successUrl = `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl = `${process.env.NEXT_PUBLIC_APP_URL}/settings/subscription?cancelled=true`
    } = validationResult.data;

    // Check if user already has an active subscription
    const { data: existingSubscription } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    if (existingSubscription) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'SUBSCRIPTION_EXISTS', 
            message: 'You already have an active subscription. Please manage it from your billing portal.' 
          } 
        },
        { status: 400 }
      );
    }

    // Get or create Stripe customer
    let stripeCustomerId: string;
    
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('stripe_customer_id, full_name, email')
      .eq('user_id', user.id)
      .single();

    if (profile?.stripe_customer_id) {
      stripeCustomerId = profile.stripe_customer_id;
    } else {
      // Create new Stripe customer
      const customer = await stripe.customers.create({
        email: user.email || profile?.email,
        name: profile?.full_name,
        metadata: {
          user_id: user.id,
          email: user.email,
        },
      });

      stripeCustomerId = customer.id;

      // Save Stripe customer ID to profile
      await supabase
        .from('user_profiles')
        .update({ 
          stripe_customer_id: stripeCustomerId,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);
    }

    // Prepare checkout session parameters
    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      customer: stripeCustomerId,
      payment_method_types: ['card'],
      billing_address_collection: 'required',
      line_items: [
        {
          price: priceId,
          quantity: quantity,
        },
      ],
      mode: 'subscription',
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        user_id: user.id,
        ...metadata,
      },
      subscription_data: {
        trial_settings: {
          end_behavior: {
            missing_payment_method: 'cancel',
          },
        },
        metadata: {
          user_id: user.id,
        },
      },
      allow_promotion_codes: true,
      customer_update: {
        address: 'auto',
        name: 'auto',
      },
      phone_number_collection: {
        enabled: true,
      },
      tax_id_collection: {
        enabled: true,
      },
      automatic_tax: {
        enabled: true,
      },
      consent_collection: {
        terms_of_service: 'required',
      },
    };

    // Apply coupon if provided
    if (couponCode) {
      try {
        const coupon = await stripe.coupons.retrieve(couponCode);
        if (coupon && coupon.valid) {
          sessionParams.discounts = [{ coupon: couponCode }];
        }
      } catch (error) {
        console.error('Invalid coupon code:', couponCode);
        // Continue without applying the coupon
      }
    }

    // Add trial period for new users
    const accountAge = Date.now() - new Date(user.created_at).getTime();
    const oneDayInMs = 24 * 60 * 60 * 1000;
    
    if (accountAge < oneDayInMs * 7) { // Account less than 7 days old
      sessionParams.subscription_data!.trial_period_days = 14;
    }

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create(sessionParams);

    // Log checkout attempt
    await supabase.from('audit_logs').insert({
      user_id: user.id,
      action: 'checkout_initiated',
      resource_type: 'subscription',
      resource_id: session.id,
      metadata: {
        price_id: priceId,
        quantity: quantity,
        coupon: couponCode,
      },
      ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
      user_agent: request.headers.get('user-agent'),
      created_at: new Date().toISOString(),
    });

    // Return checkout session details
    return NextResponse.json(
      {
        success: true,
        data: {
          sessionId: session.id,
          checkoutUrl: session.url,
          expiresAt: new Date(session.expires_at * 1000).toISOString(),
        },
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('Checkout session creation error:', error);

    // Handle Stripe-specific errors
    if (error instanceof Stripe.errors.StripeError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: error.code || 'STRIPE_ERROR',
            message: error.message,
            type: error.type,
          },
        },
        { status: error.statusCode || 500 }
      );
    }

    // Generic error response
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to create checkout session',
        },
      },
      { status: 500 }
    );
  }
}

// Handle OPTIONS request for CORS
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

// Get subscription plans endpoint
export async function GET(request: NextRequest) {
  try {
    // Get authenticated user (optional for pricing info)
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Get user's current subscription if authenticated
    let currentPlan = 'free';
    if (user) {
      const { data: subscription } = await supabase
        .from('subscriptions')
        .select('plan_id, status')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .single();

      if (subscription) {
        currentPlan = subscription.plan_id;
      }
    }

    // Fetch prices from Stripe
    const prices = await stripe.prices.list({
      active: true,
      expand: ['data.product'],
    });

    // Format pricing data
    const plans = Object.entries(PRICING_PLANS).map(([key, plan]) => {
      if (key === 'free') {
        return {
          id: 'free',
          name: plan.name,
          price: {
            monthly: 0,
            yearly: 0,
          },
          features: plan.features,
          limits: plan.limits,
          current: currentPlan === 'free',
        };
      }

      if (key === 'enterprise') {
        return {
          id: 'enterprise',
          name: plan.name,
          price: {
            custom: true,
          },
          features: plan.features,
          current: false,
        };
      }

      // Find Stripe prices for this plan
      const monthlyPrice = prices.data.find(p => p.id === plan.monthly);
      const yearlyPrice = prices.data.find(p => p.id === plan.yearly);

      return {
        id: key,
        name: plan.name,
        price: {
          monthly: monthlyPrice ? monthlyPrice.unit_amount! / 100 : null,
          yearly: yearlyPrice ? yearlyPrice.unit_amount! / 100 : null,
          currency: monthlyPrice?.currency || 'usd',
        },
        features: plan.features,
        limits: plan.limits,
        current: currentPlan === key,
        priceIds: {
          monthly: plan.monthly,
          yearly: plan.yearly,
        },
      };
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          plans,
          currentPlan,
        },
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('Error fetching pricing plans:', error);

    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to fetch pricing plans',
        },
      },
      { status: 500 }
    );
  }
}