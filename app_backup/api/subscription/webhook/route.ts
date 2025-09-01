// app/api/subscription/webhook/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import Stripe from 'stripe';

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-10-28.acacia',
  typescript: true,
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

// Webhook event handlers
const eventHandlers: Record<string, (event: Stripe.Event) => Promise<void>> = {
  'checkout.session.completed': handleCheckoutSessionCompleted,
  'customer.subscription.created': handleSubscriptionCreated,
  'customer.subscription.updated': handleSubscriptionUpdated,
  'customer.subscription.deleted': handleSubscriptionDeleted,
  'customer.subscription.trial_will_end': handleTrialWillEnd,
  'invoice.payment_succeeded': handleInvoicePaymentSucceeded,
  'invoice.payment_failed': handleInvoicePaymentFailed,
  'invoice.upcoming': handleUpcomingInvoice,
  'payment_method.attached': handlePaymentMethodAttached,
  'payment_method.detached': handlePaymentMethodDetached,
  'customer.updated': handleCustomerUpdated,
  'charge.dispute.created': handleDisputeCreated,
  'charge.refunded': handleChargeRefunded,
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signature = headers().get('stripe-signature');

    if (!signature) {
      return NextResponse.json(
        { error: 'Missing stripe-signature header' },
        { status: 400 }
      );
    }

    // Verify webhook signature
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 400 }
      );
    }

    // Log webhook event
    const supabase = createClient();
    await supabase.from('webhook_logs').insert({
      source: 'stripe',
      event_type: event.type,
      event_id: event.id,
      payload: event.data,
      created_at: new Date().toISOString(),
    });

    // Handle the event
    const handler = eventHandlers[event.type];
    if (handler) {
      try {
        await handler(event);
        console.log(`Successfully handled ${event.type}`);
      } catch (error) {
        console.error(`Error handling ${event.type}:`, error);
        
        // Log error but return success to Stripe
        await supabase.from('webhook_logs').update({
          error: error instanceof Error ? error.message : 'Unknown error',
          processed_at: new Date().toISOString(),
        }).eq('event_id', event.id);
      }
    } else {
      console.log(`Unhandled event type: ${event.type}`);
    }

    // Return success response
    return NextResponse.json(
      { received: true, type: event.type },
      { status: 200 }
    );

  } catch (error) {
    console.error('Webhook processing error:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}

// Handle checkout session completed
async function handleCheckoutSessionCompleted(event: Stripe.Event) {
  const session = event.data.object as Stripe.Checkout.Session;
  const supabase = createClient();

  if (session.mode === 'subscription') {
    const subscription = await stripe.subscriptions.retrieve(
      session.subscription as string
    );

    const userId = session.metadata?.user_id;
    if (!userId) {
      throw new Error('Missing user_id in session metadata');
    }

    // Create or update subscription record
    const subscriptionData = {
      user_id: userId,
      stripe_subscription_id: subscription.id,
      stripe_customer_id: subscription.customer as string,
      status: subscription.status,
      plan_id: getPlanFromPriceId(subscription.items.data[0].price.id),
      price_id: subscription.items.data[0].price.id,
      quantity: subscription.items.data[0].quantity || 1,
      current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
      current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
      cancel_at_period_end: subscription.cancel_at_period_end,
      canceled_at: subscription.canceled_at 
        ? new Date(subscription.canceled_at * 1000).toISOString() 
        : null,
      trial_start: subscription.trial_start 
        ? new Date(subscription.trial_start * 1000).toISOString() 
        : null,
      trial_end: subscription.trial_end 
        ? new Date(subscription.trial_end * 1000).toISOString() 
        : null,
      amount: subscription.items.data[0].price.unit_amount || 0,
      currency: subscription.items.data[0].price.currency,
      interval: subscription.items.data[0].price.recurring?.interval,
      metadata: subscription.metadata,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    await supabase.from('subscriptions').upsert(subscriptionData, {
      onConflict: 'stripe_subscription_id',
    });

    // Update user profile with subscription tier
    await supabase.from('user_profiles').update({
      subscription_tier: subscriptionData.plan_id,
      subscription_status: subscriptionData.status,
      updated_at: new Date().toISOString(),
    }).eq('user_id', userId);

    // Send welcome email
    await sendSubscriptionEmail(userId, 'welcome', {
      plan: subscriptionData.plan_id,
      trialEnd: subscriptionData.trial_end,
    });

    // Log subscription creation
    await supabase.from('audit_logs').insert({
      user_id: userId,
      action: 'subscription_created',
      resource_type: 'subscription',
      resource_id: subscription.id,
      metadata: {
        plan: subscriptionData.plan_id,
        amount: subscriptionData.amount / 100,
        currency: subscriptionData.currency,
      },
      created_at: new Date().toISOString(),
    });
  }
}

// Handle subscription created
async function handleSubscriptionCreated(event: Stripe.Event) {
  const subscription = event.data.object as Stripe.Subscription;
  const supabase = createClient();

  // Get user ID from customer metadata
  const customer = await stripe.customers.retrieve(subscription.customer as string);
  const userId = (customer as Stripe.Customer).metadata?.user_id;

  if (!userId) {
    console.error('No user_id found in customer metadata');
    return;
  }

  const subscriptionData = {
    user_id: userId,
    stripe_subscription_id: subscription.id,
    stripe_customer_id: subscription.customer as string,
    status: subscription.status,
    plan_id: getPlanFromPriceId(subscription.items.data[0].price.id),
    price_id: subscription.items.data[0].price.id,
    quantity: subscription.items.data[0].quantity || 1,
    current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
    current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
    cancel_at_period_end: subscription.cancel_at_period_end,
    trial_end: subscription.trial_end 
      ? new Date(subscription.trial_end * 1000).toISOString() 
      : null,
    amount: subscription.items.data[0].price.unit_amount || 0,
    currency: subscription.items.data[0].price.currency,
    interval: subscription.items.data[0].price.recurring?.interval,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  await supabase.from('subscriptions').insert(subscriptionData);
}

// Handle subscription updated
async function handleSubscriptionUpdated(event: Stripe.Event) {
  const subscription = event.data.object as Stripe.Subscription;
  const supabase = createClient();

  const subscriptionData = {
    status: subscription.status,
    plan_id: getPlanFromPriceId(subscription.items.data[0].price.id),
    price_id: subscription.items.data[0].price.id,
    quantity: subscription.items.data[0].quantity || 1,
    current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
    current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
    cancel_at_period_end: subscription.cancel_at_period_end,
    canceled_at: subscription.canceled_at 
      ? new Date(subscription.canceled_at * 1000).toISOString() 
      : null,
    trial_end: subscription.trial_end 
      ? new Date(subscription.trial_end * 1000).toISOString() 
      : null,
    amount: subscription.items.data[0].price.unit_amount || 0,
    updated_at: new Date().toISOString(),
  };

  const { data: existingSub } = await supabase
    .from('subscriptions')
    .select('user_id, plan_id')
    .eq('stripe_subscription_id', subscription.id)
    .single();

  if (existingSub) {
    await supabase
      .from('subscriptions')
      .update(subscriptionData)
      .eq('stripe_subscription_id', subscription.id);

    // Update user profile
    await supabase.from('user_profiles').update({
      subscription_tier: subscriptionData.plan_id,
      subscription_status: subscriptionData.status,
      updated_at: new Date().toISOString(),
    }).eq('user_id', existingSub.user_id);

    // Check for plan change
    if (existingSub.plan_id !== subscriptionData.plan_id) {
      await sendSubscriptionEmail(existingSub.user_id, 'plan_changed', {
        oldPlan: existingSub.plan_id,
        newPlan: subscriptionData.plan_id,
      });

      // Log plan change
      await supabase.from('audit_logs').insert({
        user_id: existingSub.user_id,
        action: 'subscription_plan_changed',
        resource_type: 'subscription',
        resource_id: subscription.id,
        metadata: {
          old_plan: existingSub.plan_id,
          new_plan: subscriptionData.plan_id,
        },
        created_at: new Date().toISOString(),
      });
    }
  }
}

// Handle subscription deleted
async function handleSubscriptionDeleted(event: Stripe.Event) {
  const subscription = event.data.object as Stripe.Subscription;
  const supabase = createClient();

  const { data: existingSub } = await supabase
    .from('subscriptions')
    .select('user_id')
    .eq('stripe_subscription_id', subscription.id)
    .single();

  if (existingSub) {
    // Update subscription status
    await supabase
      .from('subscriptions')
      .update({
        status: 'cancelled',
        canceled_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('stripe_subscription_id', subscription.id);

    // Update user profile
    await supabase.from('user_profiles').update({
      subscription_tier: 'free',
      subscription_status: 'cancelled',
      updated_at: new Date().toISOString(),
    }).eq('user_id', existingSub.user_id);

    // Send cancellation email
    await sendSubscriptionEmail(existingSub.user_id, 'cancelled', {
      endDate: new Date(subscription.current_period_end * 1000).toISOString(),
    });

    // Log cancellation
    await supabase.from('audit_logs').insert({
      user_id: existingSub.user_id,
      action: 'subscription_cancelled',
      resource_type: 'subscription',
      resource_id: subscription.id,
      created_at: new Date().toISOString(),
    });
  }
}

// Handle trial will end
async function handleTrialWillEnd(event: Stripe.Event) {
  const subscription = event.data.object as Stripe.Subscription;
  const supabase = createClient();

  const { data: existingSub } = await supabase
    .from('subscriptions')
    .select('user_id')
    .eq('stripe_subscription_id', subscription.id)
    .single();

  if (existingSub && subscription.trial_end) {
    // Send trial ending reminder
    await sendSubscriptionEmail(existingSub.user_id, 'trial_ending', {
      trialEnd: new Date(subscription.trial_end * 1000).toISOString(),
      plan: getPlanFromPriceId(subscription.items.data[0].price.id),
    });

    // Create notification
    await supabase.from('notifications').insert({
      user_id: existingSub.user_id,
      type: 'trial_ending',
      title: 'Your trial is ending soon',
      message: `Your trial ends in 3 days. Add a payment method to continue enjoying all features.`,
      data: {
        subscription_id: subscription.id,
        trial_end: subscription.trial_end,
      },
      created_at: new Date().toISOString(),
    });
  }
}

// Handle invoice payment succeeded
async function handleInvoicePaymentSucceeded(event: Stripe.Event) {
  const invoice = event.data.object as Stripe.Invoice;
  const supabase = createClient();

  if (invoice.subscription) {
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('user_id')
      .eq('stripe_subscription_id', invoice.subscription)
      .single();

    if (subscription) {
      // Log payment
      await supabase.from('payments').insert({
        user_id: subscription.user_id,
        stripe_invoice_id: invoice.id,
        stripe_payment_intent_id: invoice.payment_intent as string,
        amount: invoice.amount_paid,
        currency: invoice.currency,
        status: 'succeeded',
        description: invoice.description,
        created_at: new Date().toISOString(),
      });

      // Send receipt
      await sendSubscriptionEmail(subscription.user_id, 'payment_success', {
        amount: invoice.amount_paid / 100,
        currency: invoice.currency.toUpperCase(),
        invoiceUrl: invoice.hosted_invoice_url,
      });
    }
  }
}

// Handle invoice payment failed
async function handleInvoicePaymentFailed(event: Stripe.Event) {
  const invoice = event.data.object as Stripe.Invoice;
  const supabase = createClient();

  if (invoice.subscription) {
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('user_id')
      .eq('stripe_subscription_id', invoice.subscription)
      .single();

    if (subscription) {
      // Log failed payment
      await supabase.from('payments').insert({
        user_id: subscription.user_id,
        stripe_invoice_id: invoice.id,
        stripe_payment_intent_id: invoice.payment_intent as string,
        amount: invoice.amount_due,
        currency: invoice.currency,
        status: 'failed',
        error: 'Payment failed',
        created_at: new Date().toISOString(),
      });

      // Send payment failed email
      await sendSubscriptionEmail(subscription.user_id, 'payment_failed', {
        amount: invoice.amount_due / 100,
        currency: invoice.currency.toUpperCase(),
        retryUrl: invoice.hosted_invoice_url,
      });

      // Create urgent notification
      await supabase.from('notifications').insert({
        user_id: subscription.user_id,
        type: 'payment_failed',
        title: 'Payment Failed',
        message: 'We were unable to process your payment. Please update your payment method to avoid service interruption.',
        priority: 'urgent',
        data: {
          invoice_id: invoice.id,
          amount: invoice.amount_due,
        },
        created_at: new Date().toISOString(),
      });
    }
  }
}

// Handle upcoming invoice
async function handleUpcomingInvoice(event: Stripe.Event) {
  const invoice = event.data.object as Stripe.Invoice;
  const supabase = createClient();

  if (invoice.subscription) {
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('user_id')
      .eq('stripe_subscription_id', invoice.subscription)
      .single();

    if (subscription) {
      // Send upcoming charge notification
      await sendSubscriptionEmail(subscription.user_id, 'upcoming_invoice', {
        amount: invoice.amount_due / 100,
        currency: invoice.currency.toUpperCase(),
        date: new Date((invoice.period_end || 0) * 1000).toISOString(),
      });
    }
  }
}

// Handle payment method attached
async function handlePaymentMethodAttached(event: Stripe.Event) {
  const paymentMethod = event.data.object as Stripe.PaymentMethod;
  const supabase = createClient();

  if (paymentMethod.customer) {
    const customer = await stripe.customers.retrieve(paymentMethod.customer as string);
    const userId = (customer as Stripe.Customer).metadata?.user_id;

    if (userId) {
      // Log payment method addition
      await supabase.from('audit_logs').insert({
        user_id: userId,
        action: 'payment_method_added',
        resource_type: 'payment_method',
        resource_id: paymentMethod.id,
        metadata: {
          type: paymentMethod.type,
          brand: paymentMethod.card?.brand,
          last4: paymentMethod.card?.last4,
        },
        created_at: new Date().toISOString(),
      });
    }
  }
}

// Handle payment method detached
async function handlePaymentMethodDetached(event: Stripe.Event) {
  const paymentMethod = event.data.object as Stripe.PaymentMethod;
  const supabase = createClient();

  // Payment method is already detached, so we need to find the user differently
  // This would typically be handled through your application logic
  console.log('Payment method detached:', paymentMethod.id);
}

// Handle customer updated
async function handleCustomerUpdated(event: Stripe.Event) {
  const customer = event.data.object as Stripe.Customer;
  const supabase = createClient();

  const userId = customer.metadata?.user_id;
  if (userId) {
    // Update user profile with customer info
    await supabase.from('user_profiles').update({
      stripe_customer_id: customer.id,
      updated_at: new Date().toISOString(),
    }).eq('user_id', userId);
  }
}

// Handle dispute created
async function handleDisputeCreated(event: Stripe.Event) {
  const dispute = event.data.object as Stripe.Dispute;
  const supabase = createClient();

  // Log dispute and alert admins
  console.error('DISPUTE CREATED:', dispute.id, dispute.amount);
  
  // You would typically send an urgent notification to admins here
  await supabase.from('admin_alerts').insert({
    type: 'dispute',
    severity: 'critical',
    title: 'Payment Dispute Created',
    description: `A dispute for $${dispute.amount / 100} has been created.`,
    data: dispute,
    created_at: new Date().toISOString(),
  });
}

// Handle charge refunded
async function handleChargeRefunded(event: Stripe.Event) {
  const charge = event.data.object as Stripe.Charge;
  const supabase = createClient();

  if (charge.customer) {
    const customer = await stripe.customers.retrieve(charge.customer as string);
    const userId = (customer as Stripe.Customer).metadata?.user_id;

    if (userId) {
      // Log refund
      await supabase.from('payments').insert({
        user_id: userId,
        stripe_charge_id: charge.id,
        amount: -(charge.amount_refunded || 0),
        currency: charge.currency,
        status: 'refunded',
        description: 'Refund',
        created_at: new Date().toISOString(),
      });

      // Send refund notification
      await sendSubscriptionEmail(userId, 'refund_processed', {
        amount: (charge.amount_refunded || 0) / 100,
        currency: charge.currency.toUpperCase(),
      });
    }
  }
}

// Helper functions
function getPlanFromPriceId(priceId: string): string {
  const priceMap: Record<string, string> = {
    [process.env.STRIPE_PRO_MONTHLY_PRICE_ID!]: 'pro',
    [process.env.STRIPE_PRO_YEARLY_PRICE_ID!]: 'pro',
    [process.env.STRIPE_TEAM_MONTHLY_PRICE_ID!]: 'team',
    [process.env.STRIPE_TEAM_YEARLY_PRICE_ID!]: 'team',
  };

  return priceMap[priceId] || 'free';
}

async function sendSubscriptionEmail(
  userId: string, 
  type: string, 
  data: Record<string, any>
) {
  const supabase = createClient();
  
  // Get user email
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('email, full_name')
    .eq('user_id', userId)
    .single();

  if (!profile) return;

  // Queue email
  await supabase.from('email_queue').insert({
    to: profile.email,
    template: `subscription_${type}`,
    data: {
      name: profile.full_name,
      ...data,
    },
    created_at: new Date().toISOString(),
  });
}

// Verify webhook endpoint
export async function GET(request: NextRequest) {
  return NextResponse.json(
    { 
      status: 'ready',
      endpoint: process.env.STRIPE_WEBHOOK_ENDPOINT,
      configured: !!webhookSecret,
    },
    { status: 200 }
  );
}