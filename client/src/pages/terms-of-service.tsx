import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function TermsOfService() {
  return (
    <div className="container mx-auto max-w-4xl py-8 px-4">
      <div className="mb-6">
        <Link href="/">
          <Button variant="outline" size="sm" data-testid="button-back-home">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Terms of Service</CardTitle>
          <p className="text-sm text-muted-foreground">
            Last updated: August 27, 2025
          </p>
        </CardHeader>
        <CardContent className="prose dark:prose-invert max-w-none">
          <div className="space-y-6 text-sm">
            <section>
              <h2 className="text-lg font-semibold mb-3">1. Acceptance of Terms</h2>
              <p>
                By accessing and using Bedtime by You ("Service"), you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">2. Service Description</h2>
              <p>
                Bedtime by You provides AI-powered personalized bedtime story generation services. Our service creates custom stories based on user inputs including child's name, age, interests, and other preferences.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">3. User Accounts and Data</h2>
              <p>
                When creating an account, you must provide accurate and complete information. You are solely responsible for the activity that occurs on your account and for maintaining the security of your account credentials.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">4. Payment Terms</h2>
              <ul className="list-disc pl-6 space-y-2">
                <li>Single stories are priced at $7 with optional illustration upgrades</li>
                <li>3-story packs are available for $12</li>
                <li>Monthly unlimited subscriptions are $19.99/month</li>
                <li>All payments are processed securely through Stripe</li>
                <li>Refunds may be issued at our discretion within 7 days of purchase</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">5. Referral Program</h2>
              <p>
                Our referral program rewards users for successful referrals. Referrers receive promotional codes for free illustration upgrades when their referred users make their first purchase. Referral rewards are subject to verification and may be revoked for fraudulent activity.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">6. Content and Intellectual Property</h2>
              <p>
                Stories generated through our service are created using AI technology. You retain rights to the personalized content based on your inputs, but the underlying AI technology and service remain our intellectual property.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">7. Prohibited Uses</h2>
              <ul className="list-disc pl-6 space-y-2">
                <li>Using the service for any unlawful purpose</li>
                <li>Attempting to reverse engineer or access our AI models</li>
                <li>Sharing account credentials with unauthorized parties</li>
                <li>Creating multiple accounts to abuse free trials or referral programs</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">8. Limitation of Liability</h2>
              <p>
                In no event shall Bedtime by You, nor its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential, or punitive damages arising out of your use of the service.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">9. Changes to Terms</h2>
              <p>
                We reserve the right to modify these terms at any time. Changes will be effective immediately upon posting. Your continued use of the service after changes are posted constitutes acceptance of the modified terms.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">10. Contact Information</h2>
              <p>
                If you have any questions about these Terms of Service, please contact us through our support channels.
              </p>
            </section>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}