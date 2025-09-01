// app/api/subscription/create-portal/route.ts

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
const createPortalSchema = z.object({
  returnUrl: z.string().url().optional(),
  flowData: z.object({
    type: z.enum(['payment_method_update', 'subscription_cancel', 'subscription_update']).optional(),
    subscription_update: z.object({
      subscription: z.string().optional(),
    }).optional(),
    subscription_cancel: z.object({
      subscription: z.string().optional(),
    }).optional(),
  }).optional(),
});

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
    const validationResult = createPortalSchema.safeParse(body);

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
      returnUrl = `${process.env.NEXT_PUBLIC_APP_URL}/settings/subscription`,
      flowData 
    } = validationResult.data;

    // Get user's Stripe customer ID
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('stripe_customer_id, email, full_name')
      .eq('user_id', user.id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'PROFILE_NOT_FOUND', 
            message: 'User profile not found' 
          } 
        },
        { status: 404 }
      );
    }

    let stripeCustomerId = profile.stripe_customer_id;

    // Create Stripe customer if doesn't exist
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email: user.email || profile.email,
        name: profile.full_name,
        metadata: {
          user_id: user.id,
          email: user.email,
        },
      });

      stripeCustomerId = customer.id;

      // Save Stripe customer ID
      await supabase
        .from('user_profiles')
        .update({ 
          stripe_customer_id: stripeCustomerId,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);
    }

    // Get active subscription
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    // Create portal session configuration
    const sessionConfig: Stripe.BillingPortal.SessionCreateParams = {
      customer: stripeCustomerId,
      return_url: returnUrl,
    };

    // Add flow data if provided
    if (flowData) {
      sessionConfig.flow_data = flowData as any;
    }

    // Create the portal session
    const portalSession = await stripe.billingPortal.sessions.create(sessionConfig);

    // Log portal access
    await supabase.from('audit_logs').insert({
      user_id: user.id,
      action: 'billing_portal_accessed',
      resource_type: 'subscription',
      resource_id: subscription?.stripe_subscription_id || 'none',
      metadata: {
        portal_session_id: portalSession.id,
        flow_type: flowData?.type,
      },
      ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
      user_agent: request.headers.get('user-agent'),
      created_at: new Date().toISOString(),
    });

    // Return portal URL
    return NextResponse.json(
      {
        success: true,
        data: {
          portalUrl: portalSession.url,
          sessionId: portalSession.id,
        },
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('Portal session creation error:', error);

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
          message: 'Failed to create portal session',
        },
      },
      { status: 500 }
    );
  }
}

// Get subscription details
export async function GET(request: NextRequest) {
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

    // Get subscription from database
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (subError || !subscription) {
      // User has no subscription
      return NextResponse.json(
        {
          success: true,
          data: {
            hasSubscription: false,
            status: 'none',
            plan: 'free',
            features: {
              dailyHours: 5,
              historyDays: 7,
              screenshots: 100,
              aiInsights: false,
              customReports: false,
              apiAccess: false,
              teamFeatures: false,
            },
          },
        },
        { status: 200 }
      );
    }

    // Get Stripe subscription details if active
    let stripeSubscription = null;
    let upcomingInvoice = null;
    let paymentMethod = null;

    if (subscription.stripe_subscription_id && subscription.status === 'active') {
      try {
        // Fetch subscription from Stripe
        stripeSubscription = await stripe.subscriptions.retrieve(
          subscription.stripe_subscription_id,
          {
            expand: ['default_payment_method', 'latest_invoice'],
          }
        );

        // Get upcoming invoice
        if (subscription.stripe_customer_id) {
          try {
            upcomingInvoice = await stripe.invoices.retrieveUpcoming({
              customer: subscription.stripe_customer_id,
              subscription: subscription.stripe_subscription_id,
            });
          } catch (err) {
            // No upcoming invoice (might be canceled or in trial)
            console.log('No upcoming invoice found');
          }
        }

        // Get payment method details
        if (stripeSubscription.default_payment_method) {
          const pm = stripeSubscription.default_payment_method;
          if (typeof pm === 'object') {
            paymentMethod = {
              type: pm.type,
              card: pm.card ? {
                brand: pm.card.brand,
                last4: pm.card.last4,
                expMonth: pm.card.exp_month,
                expYear: pm.card.exp_year,
              } : null,
            };
          }
        }
      } catch (err) {
        console.error('Error fetching Stripe subscription:', err);
      }
    }

    // Get usage statistics
    const { data: usage } = await supabase
      .from('usage_stats')
      .select('*')
      .eq('user_id', user.id)
      .gte('date', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
      .order('date', { ascending: false });

    // Calculate usage metrics
    const currentMonthUsage = usage?.reduce((acc, day) => ({
      hours: acc.hours + (day.hours_tracked || 0),
      screenshots: acc.screenshots + (day.screenshots_taken || 0),
      reports: acc.reports + (day.reports_generated || 0),
    }), { hours: 0, screenshots: 0, reports: 0 }) || { hours: 0, screenshots: 0, reports: 0 };

    // Get plan limits based on subscription
    const planLimits = getPlanLimits(subscription.plan_id);

    // Format subscription data
    const subscriptionData = {
      hasSubscription: true,
      id: subscription.id,
      status: subscription.status,
      plan: subscription.plan_id,
      currentPeriod: {
        start: subscription.current_period_start,
        end: subscription.current_period_end,
      },
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
      canceledAt: subscription.canceled_at,
      trialEnd: subscription.trial_end,
      nextBillingDate: stripeSubscription?.current_period_end 
        ? new Date(stripeSubscription.current_period_end * 1000).toISOString()
        : subscription.current_period_end,
      amount: upcomingInvoice?.amount_due 
        ? upcomingInvoice.amount_due / 100
        : subscription.amount / 100,
      currency: upcomingInvoice?.currency || subscription.currency || 'usd',
      paymentMethod,
      usage: {
        current: currentMonthUsage,
        limits: planLimits,
        percentages: {
          hours: planLimits.dailyHours === -1 ? 0 : (currentMonthUsage.hours / (planLimits.dailyHours * 30)) * 100,
          screenshots: planLimits.screenshots === -1 ? 0 : (currentMonthUsage.screenshots / planLimits.screenshots) * 100,
          reports: planLimits.reports === -1 ? 0 : (currentMonthUsage.reports / planLimits.reports) * 100,
        },
      },
      features: getFeaturesByPlan(subscription.plan_id),
      invoices: [],
    };

    // Get recent invoices
    if (subscription.stripe_customer_id) {
      try {
        const invoices = await stripe.invoices.list({
          customer: subscription.stripe_customer_id,
          limit: 5,
        });

        subscriptionData.invoices = invoices.data.map(invoice => ({
          id: invoice.id,
          number: invoice.number,
          amount: invoice.amount_paid / 100,
          currency: invoice.currency,
          status: invoice.status,
          date: new Date(invoice.created * 1000).toISOString(),
          pdfUrl: invoice.invoice_pdf,
          hostedUrl: invoice.hosted_invoice_url,
        }));
      } catch (err) {
        console.error('Error fetching invoices:', err);
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: subscriptionData,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('Error fetching subscription details:', error);

    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to fetch subscription details',
        },
      },
      { status: 500 }
    );
  }
}

// Cancel subscription
export async function DELETE(request: NextRequest) {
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

    // Get active subscription
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    if (subError || !subscription) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'NO_SUBSCRIPTION', 
            message: 'No active subscription found' 
          } 
        },
        { status: 404 }
      );
    }

    // Cancel subscription in Stripe
    if (subscription.stripe_subscription_id) {
      const canceledSubscription = await stripe.subscriptions.update(
        subscription.stripe_subscription_id,
        {
          cancel_at_period_end: true,
          metadata: {
            canceled_by: user.id,
            canceled_at: new Date().toISOString(),
          },
        }
      );

      // Update subscription in database
      await supabase
        .from('subscriptions')
        .update({
          cancel_at_period_end: true,
          canceled_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', subscription.id);

      // Log cancellation
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'subscription_canceled',
        resource_type: 'subscription',
        resource_id: subscription.id,
        metadata: {
          stripe_subscription_id: subscription.stripe_subscription_id,
          plan: subscription.plan_id,
          reason: 'user_requested',
        },
        ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
        user_agent: request.headers.get('user-agent'),
        created_at: new Date().toISOString(),
      });

      return NextResponse.json(
        {
          success: true,
          data: {
            message: 'Subscription will be canceled at the end of the billing period',
            cancelAt: new Date(canceledSubscription.cancel_at! * 1000).toISOString(),
          },
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'CANCELLATION_FAILED',
          message: 'Failed to cancel subscription',
        },
      },
      { status: 500 }
    );

  } catch (error) {
    console.error('Subscription cancellation error:', error);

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

    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to cancel subscription',
        },
      },
      { status: 500 }
    );
  }
}

// Helper functions
function getPlanLimits(planId: string) {
  const limits: Record<string, any> = {
    free: {
      dailyHours: 5,
      historyDays: 7,
      screenshots: 100,
      reports: 5,
      teamMembers: 1,
      storage: 1024, // MB
    },
    pro: {
      dailyHours: -1, // unlimited
      historyDays: 90,
      screenshots: -1,
      reports: -1,
      teamMembers: 1,
      storage: 10240, // 10GB
    },
    team: {
      dailyHours: -1,
      historyDays: 365,
      screenshots: -1,
      reports: -1,
      teamMembers: 50,
      storage: 102400, // 100GB
    },
    enterprise: {
      dailyHours: -1,
      historyDays: -1,
      screenshots: -1,
      reports: -1,
      teamMembers: -1,
      storage: -1,
    },
  };

  return limits[planId] || limits.free;
}

function getFeaturesByPlan(planId: string) {
  const features: Record<string, any> = {
    free: {
      tracking: true,
      basicAnalytics: true,
      screenshots: true,
      reports: false,
      aiInsights: false,
      apiAccess: false,
      teamFeatures: false,
      customIntegrations: false,
      prioritySupport: false,
    },
    pro: {
      tracking: true,
      basicAnalytics: true,
      advancedAnalytics: true,
      screenshots: true,
      reports: true,
      aiInsights: true,
      apiAccess: true,
      teamFeatures: false,
      customIntegrations: true,
      prioritySupport: false,
    },
    team: {
      tracking: true,
      basicAnalytics: true,
      advancedAnalytics: true,
      screenshots: true,
      reports: true,
      aiInsights: true,
      apiAccess: true,
      teamFeatures: true,
      customIntegrations: true,
      prioritySupport: true,
      adminDashboard: true,
      userManagement: true,
      roleBasedAccess: true,
    },
    enterprise: {
      tracking: true,
      basicAnalytics: true,
      advancedAnalytics: true,
      screenshots: true,
      reports: true,
      aiInsights: true,
      apiAccess: true,
      teamFeatures: true,
      customIntegrations: true,
      prioritySupport: true,
      adminDashboard: true,
      userManagement: true,
      roleBasedAccess: true,
      sso: true,
      auditLogs: true,
      customContracts: true,
      sla: true,
      dedicatedSupport: true,
      onPremise: true,
    },
  };

  return features[planId] || features.free;
}

// Handle OPTIONS request for CORS
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}