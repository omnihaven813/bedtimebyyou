import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { XCircle, ArrowLeft, Home } from "lucide-react";
import { Link } from "wouter";
import SEOHead from "@/components/seo-head";

export default function Cancel() {
  return (
    <div className="min-h-screen magic-bg">
      <SEOHead 
        title="Payment Cancelled - Bedtime by You"
        description="Your payment was cancelled. You can try again anytime to create your personalized bedtime story."
      />
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-2xl mx-auto">
          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mb-4">
                <XCircle className="w-8 h-8 text-orange-600" />
              </div>
              <CardTitle className="text-2xl text-orange-600">Payment Cancelled</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="text-muted-foreground">
                No worries! Your payment was cancelled and no charges were made.
              </p>
              
              <p className="text-sm text-muted-foreground">
                You can try the checkout process again anytime, or explore our free trial to see what we offer.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button asChild>
                  <Link href="/checkout">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Try Again
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/">
                    <Home className="w-4 h-4 mr-2" />
                    Back to Home
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/free-trial">
                    Try Free Sample
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}