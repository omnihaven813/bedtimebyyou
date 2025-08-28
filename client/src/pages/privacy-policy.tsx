import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function PrivacyPolicy() {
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
          <CardTitle className="text-2xl">Privacy Policy</CardTitle>
          <p className="text-sm text-muted-foreground">
            Last updated: August 27, 2025
          </p>
        </CardHeader>
        <CardContent className="prose dark:prose-invert max-w-none">
          <div className="space-y-6 text-sm">
            <section>
              <h2 className="text-lg font-semibold mb-3">1. Information We Collect</h2>
              <div className="space-y-4">
                <div>
                  <h3 className="font-medium mb-2">Personal Information</h3>
                  <p>We collect information you provide directly to us, including:</p>
                  <ul className="list-disc pl-6 space-y-1 mt-2">
                    <li>Email address for account creation and communication</li>
                    <li>Child's name, age, and interests for story personalization</li>
                    <li>Payment information processed securely through Stripe</li>
                    <li>Photos uploaded for character creation (with your explicit consent)</li>
                    <li>Voice recordings if you use our voice cloning features</li>
                  </ul>
                </div>
                
                <div>
                  <h3 className="font-medium mb-2">Usage Information</h3>
                  <p>We automatically collect certain information about your use of our service:</p>
                  <ul className="list-disc pl-6 space-y-1 mt-2">
                    <li>Stories generated and downloaded</li>
                    <li>Feature usage and preferences</li>
                    <li>Technical information about your device and browser</li>
                    <li>Analytics data through Google Analytics and Meta Pixel</li>
                  </ul>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">2. How We Use Your Information</h2>
              <ul className="list-disc pl-6 space-y-2">
                <li>To provide and improve our storytelling services</li>
                <li>To personalize stories based on your inputs</li>
                <li>To process payments and manage subscriptions</li>
                <li>To send service-related communications</li>
                <li>To analyze service usage and optimize performance</li>
                <li>To process referral rewards and track referral activity</li>
                <li>To comply with legal obligations</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">3. Third-Party Services</h2>
              <div className="space-y-3">
                <div>
                  <h3 className="font-medium">AI Services</h3>
                  <p>We use OpenAI's services to generate stories and illustrations. Story content is processed according to OpenAI's privacy policy.</p>
                </div>
                
                <div>
                  <h3 className="font-medium">Payment Processing</h3>
                  <p>Stripe processes all payments. We do not store complete payment information on our servers.</p>
                </div>
                
                <div>
                  <h3 className="font-medium">Analytics</h3>
                  <p>We use Google Analytics 4 and Meta Pixel to understand service usage and improve our offerings. These services may track your activity across websites.</p>
                </div>

                <div>
                  <h3 className="font-medium">Email Services</h3>
                  <p>We use SendGrid to send service emails including order confirmations and referral rewards.</p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">4. Information Sharing</h2>
              <p>We do not sell or rent your personal information. We may share information in these situations:</p>
              <ul className="list-disc pl-6 space-y-2 mt-2">
                <li>With service providers who help us operate our business (OpenAI, Stripe, SendGrid)</li>
                <li>To comply with legal requirements or protect our rights</li>
                <li>In connection with a business transfer or acquisition</li>
                <li>With your explicit consent</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">5. Data Security</h2>
              <p>
                We implement appropriate security measures to protect your information. However, no internet transmission is completely secure, and we cannot guarantee absolute security.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">6. Children's Privacy</h2>
              <p>
                Our service is designed for families with children, but we do not knowingly collect personal information directly from children under 13. Parents and guardians are responsible for providing children's information for story personalization.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">7. Data Retention & Photo Uploads</h2>
              <div className="space-y-3">
                <div>
                  <h3 className="font-medium mb-2">Photo Upload Privacy</h3>
                  <p>When you upload photos for character creation:</p>
                  <ul className="list-disc pl-6 space-y-1 mt-2">
                    <li>Photos are processed securely to extract character features</li>
                    <li>Original photos are automatically deleted after 30 days unless you opt to retain them for series continuity</li>
                    <li>Generated character illustrations are kept with your stories</li>
                    <li>You can request immediate deletion of your photos at any time</li>
                    <li>We never share or display your original photos to other users</li>
                  </ul>
                </div>
                
                <div>
                  <h3 className="font-medium mb-2">Voice Cloning Files</h3>
                  <p>Voice recordings for cloning are:</p>
                  <ul className="list-disc pl-6 space-y-1 mt-2">
                    <li>Processed securely to create voice models</li>
                    <li>Stored only as long as needed for voice generation</li>
                    <li>Deletable at your request through account settings</li>
                  </ul>
                </div>
                
                <div>
                  <h3 className="font-medium mb-2">General Data Retention</h3>
                  <p>
                    We retain your account information as long as your account is active. Story content and generated materials are kept for your access. You may request complete account and data deletion at any time.
                  </p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">8. Your Data Rights</h2>
              <p>You have the right to:</p>
              <ul className="list-disc pl-6 space-y-2 mt-2">
                <li>Access the personal information we hold about you</li>
                <li>Request correction of inaccurate information</li>
                <li>Request deletion of your data ("right to be forgotten")</li>
                <li>Object to certain uses of your information</li>
                <li>Export your data in a portable format</li>
                <li>Withdraw consent for photo and voice data processing</li>
              </ul>
              <p className="mt-3">
                To exercise these rights, please visit your <Link href="/account" className="text-primary hover:underline">account settings</Link> or contact us at privacy@bedtimebyyou.com.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">8. Your Rights</h2>
              <p>Depending on your location, you may have rights including:</p>
              <ul className="list-disc pl-6 space-y-1 mt-2">
                <li>Access to your personal information</li>
                <li>Correction of inaccurate information</li>
                <li>Deletion of your information</li>
                <li>Portability of your data</li>
                <li>Opt-out of certain data processing</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">9. Cookies and Tracking</h2>
              <p>
                We use cookies and similar technologies to improve your experience, analyze usage, and for marketing purposes. You can control cookie settings through your browser.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">10. Changes to This Policy</h2>
              <p>
                We may update this privacy policy periodically. We will notify you of significant changes by email or through our service.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3">11. Contact Us</h2>
              <p>
                If you have questions about this privacy policy or your personal information, please contact us through our support channels.
              </p>
            </section>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}