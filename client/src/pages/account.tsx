import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  User, 
  Download, 
  Calendar, 
  Star,
  BookOpen, 
  Clock,
  Settings,
  Mail,
  LogOut,
  Crown,
  Zap,
  Trash2,
  AlertTriangle
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface UserAccount {
  id: string;
  email: string;
  isGuest: boolean;
  createdAt: string;
  lastSignInAt?: string;
}

interface Order {
  id: string;
  childName: string;
  totalAmount: number;
  status: string;
  createdAt: string;
  pdfUrl?: string;
}

interface SeriesStatus {
  hasActiveSeries: boolean;
  currentDay?: number;
  totalDays?: number;
  nextEpisodeEta?: string;
  isActive?: boolean;
  seriesId?: string;
}

export default function Account() {
  const [, setLocation] = useLocation();
  const [showMagicLinkForm, setShowMagicLinkForm] = useState(false);
  const [email, setEmail] = useState("");
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const queryClient = useQueryClient();

  // Get URL parameters for auth success/error states
  const urlParams = new URLSearchParams(window.location.search);
  const authSuccess = urlParams.get('auth') === 'success';
  const authError = urlParams.get('error');

  // Fetch user account data (requires authentication)
  const { data: account, isLoading: accountLoading, error: accountError } = useQuery({
    queryKey: ['/api/auth/user'],
    retry: false,
  });

  // Fetch user's orders
  const { data: orders = [] } = useQuery<Order[]>({
    queryKey: ['/api/user/orders'],
    enabled: !!account && !account.isGuest,
    retry: false,
  });

  // Fetch subscription/series status
  const { data: seriesStatus } = useQuery<SeriesStatus>({
    queryKey: ['/api/series/status'],
    enabled: !!account,
    retry: false,
  });

  // Magic link mutation
  const magicLinkMutation = useMutation({
    mutationFn: async (email: string) => {
      await apiRequest('/api/auth/magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
    },
    onSuccess: () => {
      setShowMagicLinkForm(false);
      setEmail("");
      alert('Magic link sent! Check your email.');
    },
    onError: (error) => {
      console.error('Magic link error:', error);
      alert('Failed to send magic link. Please try again.');
    },
  });

  // Delete account mutation
  const deleteAccountMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('/api/user/delete-account', {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      alert('Your account and all associated data has been deleted.');
      setLocation('/');
    },
    onError: (error) => {
      console.error('Delete account error:', error);
      alert('Failed to delete account. Please try again or contact support.');
    },
  });

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!accountLoading && (accountError || !account)) {
      // Show guest account claiming options
      return;
    }
  }, [account, accountLoading, accountError]);

  // Show auth success message
  useEffect(() => {
    if (authSuccess) {
      // Clear URL parameter and show success message
      window.history.replaceState({}, '', '/account');
    }
  }, [authSuccess]);

  if (accountLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
            <p className="text-center text-gray-600">Loading your account...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Guest account claiming interface
  if (!account || account.isGuest) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <User className="h-12 w-12 text-blue-600 mx-auto mb-4" />
            <CardTitle className="text-2xl">Claim Your Account</CardTitle>
            <CardDescription>
              Sign in to access your stories and manage your account
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {authError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-700 text-sm">
                  Authentication failed. Please try again.
                </p>
              </div>
            )}
            
            <Button 
              variant="outline"
              onClick={() => setShowMagicLinkForm(!showMagicLinkForm)}
              className="w-full"
              data-testid="button-show-magic-link"
            >
              📧 Sign in with Magic Link
            </Button>
            
            {showMagicLinkForm && (
              <div className="space-y-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  data-testid="input-magic-link-email"
                />
                <Button 
                  onClick={() => magicLinkMutation.mutate(email)}
                  disabled={!email || magicLinkMutation.isPending}
                  className="w-full"
                  data-testid="button-send-magic-link"
                >
                  {magicLinkMutation.isPending ? 'Sending...' : 'Send Magic Link'}
                </Button>
              </div>
            )}
            
            <Button 
              variant="outline"
              onClick={() => {
                alert('Google sign-in would redirect to Supabase Auth');
              }}
              className="w-full"
              data-testid="button-google-signin-account"
            >
              🔐 Sign in with Google
            </Button>
            
            <Separator />
            
            <Button 
              variant="ghost"
              onClick={() => setLocation('/')}
              className="w-full"
              data-testid="button-back-home"
            >
              ← Back to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Main account dashboard for authenticated users
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          
          {/* Account Header */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <User className="h-6 w-6" />
                  My Account
                </CardTitle>
                <CardDescription className="flex items-center gap-2 mt-2">
                  <Mail className="h-4 w-4" />
                  {account.email}
                  {!account.isGuest && (
                    <Badge variant="secondary" className="ml-2">
                      <Crown className="h-3 w-3 mr-1" />
                      Verified
                    </Badge>
                  )}
                </CardDescription>
              </div>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => {
                  // In real app, this would clear Supabase session
                  setLocation('/?logout=true');
                }}
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
            </CardHeader>
          </Card>

          {/* Series Status */}
          {seriesStatus?.hasActiveSeries && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-yellow-500" />
                  30-Day Adventure Series
                  <Badge className="bg-green-100 text-green-700">
                    {seriesStatus.isActive ? 'ACTIVE' : 'PAUSED'}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Progress</span>
                  <span>Day {seriesStatus.currentDay} of {seriesStatus.totalDays}</span>
                </div>
                <Progress 
                  value={(seriesStatus.currentDay || 0) / (seriesStatus.totalDays || 30) * 100} 
                  className="h-2"
                />
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-blue-500" />
                    <span className="text-sm">
                      Next episode: {seriesStatus.nextEpisodeEta}
                    </span>
                  </div>
                  <Button 
                    size="sm"
                    onClick={() => setLocation('/episodes/today')}
                    data-testid="button-today-episode"
                  >
                    <BookOpen className="h-4 w-4 mr-2" />
                    Today's Episode
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Past Orders */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="h-5 w-5" />
                Your Stories
              </CardTitle>
              <CardDescription>
                Download and manage your personalized bedtime stories
              </CardDescription>
            </CardHeader>
            <CardContent>
              {orders.length > 0 ? (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div key={order.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                      <div>
                        <h4 className="font-medium">{order.childName}'s Story</h4>
                        <p className="text-sm text-gray-600">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </p>
                        <Badge variant={order.status === 'completed' ? 'default' : 'secondary'}>
                          {order.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                          ${(order.totalAmount / 100).toFixed(2)}
                        </span>
                        {order.pdfUrl && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => window.open(order.pdfUrl, '_blank')}
                            data-testid={`button-download-${order.id}`}
                          >
                            <Download className="h-4 w-4 mr-2" />
                            Download PDF
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">No stories yet</p>
                  <Button 
                    onClick={() => setLocation('/')}
                    data-testid="button-create-first-story"
                  >
                    Create Your First Story
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Account Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Account Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Button 
                  variant="outline"
                  onClick={() => magicLinkMutation.mutate(account.email)}
                  disabled={magicLinkMutation.isPending}
                  data-testid="button-resend-magic-link"
                >
                  <Mail className="h-4 w-4 mr-2" />
                  {magicLinkMutation.isPending ? 'Sending...' : 'Resend Magic Link'}
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => setLocation('/contact')}
                  data-testid="button-contact-support"
                >
                  Support & Help
                </Button>
              </div>
              
              <div className="text-sm text-gray-600 space-y-1">
                <p>Account created: {new Date(account.createdAt).toLocaleDateString()}</p>
                {account.lastSignInAt && (
                  <p>Last sign in: {new Date(account.lastSignInAt).toLocaleDateString()}</p>
                )}
              </div>

              {/* Privacy and Data Section */}
              <Separator />
              <div className="space-y-4">
                <h4 className="text-sm font-medium flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                  Privacy & Data Management
                </h4>
                <div className="space-y-2">
                  <p className="text-xs text-gray-600">
                    You have full control over your data. Photos are automatically deleted after 30 days, and you can request complete data deletion at any time.
                  </p>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setShowDeleteDialog(true)}
                    data-testid="button-delete-account"
                    className="w-full md:w-auto"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete My Data
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

        </div>
      </div>

      {/* Delete Account Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <p>This action cannot be undone. This will permanently delete:</p>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                <li>Your account and all login information</li>
                <li>All generated stories and PDFs</li>
                <li>Any uploaded photos or voice recordings</li>
                <li>Your subscription and order history</li>
                <li>All personal information and preferences</li>
              </ul>
              <p className="font-semibold text-red-600">
                You will not be able to recover any of this data.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteAccountMutation.mutate()}
              className="bg-red-600 hover:bg-red-700"
              data-testid="button-confirm-delete"
              disabled={deleteAccountMutation.isPending}
            >
              {deleteAccountMutation.isPending ? 'Deleting...' : 'Yes, Delete Everything'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}