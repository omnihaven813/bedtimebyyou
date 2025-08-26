import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Share2, Mail, Facebook, Twitter, Instagram, Copy } from 'lucide-react';

interface ShareStoryDialogProps {
  orderId: string;
  storyTitle: string;
  childName: string;
}

export function ShareStoryDialog({ orderId, storyTitle, childName }: ShareStoryDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [emailForm, setEmailForm] = useState({
    recipientEmail: '',
    senderName: '',
    message: ''
  });
  const { toast } = useToast();

  const handleEmailShare = async () => {
    if (!emailForm.recipientEmail) {
      toast({
        title: "Email Required",
        description: "Please enter a recipient email address",
        variant: "destructive",
      });
      return;
    }

    setIsSharing(true);
    try {
      const response = await apiRequest("POST", `/api/story-orders/${orderId}/share-email`, emailForm);
      const result = await response.json();
      
      if (result.success) {
        toast({
          title: "Story Shared!",
          description: "Your magical story has been sent via email",
          variant: "default",
        });
        setEmailForm({ recipientEmail: '', senderName: '', message: '' });
        setIsOpen(false);
      } else {
        throw new Error(result.message || "Failed to share story");
      }
    } catch (error: any) {
      toast({
        title: "Share Failed",
        description: error.message || "Failed to share story via email",
        variant: "destructive",
      });
    } finally {
      setIsSharing(false);
    }
  };

  const getSocialShareContent = async (platform: string) => {
    try {
      const response = await apiRequest("GET", `/api/story-orders/${orderId}/social-share?platform=${platform}`);
      const content = await response.json();
      return content;
    } catch (error) {
      return null;
    }
  };

  const handleSocialShare = async (platform: string) => {
    const content = await getSocialShareContent(platform);
    if (!content) {
      toast({
        title: "Share Error",
        description: "Failed to generate share content",
        variant: "destructive",
      });
      return;
    }

    let shareUrl = '';
    switch (platform) {
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(content.url)}&quote=${encodeURIComponent(content.text)}`;
        break;
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(content.text)}`;
        break;
      case 'instagram':
        // Instagram doesn't support direct URL sharing, so copy caption to clipboard
        await navigator.clipboard.writeText(content.caption);
        toast({
          title: "Caption Copied!",
          description: "Instagram caption copied to clipboard. Open Instagram to share!",
          variant: "default",
        });
        return;
      default:
        await navigator.clipboard.writeText(`${content.text}\n${content.url}`);
        toast({
          title: "Share Text Copied!",
          description: "Share text copied to clipboard",
          variant: "default",
        });
        return;
    }

    if (shareUrl) {
      window.open(shareUrl, '_blank', 'width=600,height=400');
      
      // Track the share
      await apiRequest("POST", `/api/story-orders/${orderId}/share-email`, {
        recipientEmail: 'social@starlight.com', // Placeholder for tracking
        senderName: 'Social Share',
        message: `Shared on ${platform}`
      }).catch(() => {}); // Silent fail for tracking
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          className="flex items-center gap-2 bg-white/10 border-white/20 hover:bg-white/20"
          data-testid="button-share-story"
        >
          <Share2 className="w-4 h-4" />
          Share Story
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-gray-900 border-gray-700">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Share2 className="w-5 h-5" />
            Share "{storyTitle || `${childName}'s Adventure`}"
          </DialogTitle>
          <DialogDescription className="text-gray-300">
            Share this magical bedtime story with friends and family!
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="email" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-gray-800">
            <TabsTrigger value="email" data-testid="tab-email">
              <Mail className="w-4 h-4 mr-2" />
              Email
            </TabsTrigger>
            <TabsTrigger value="social" data-testid="tab-social">
              <Share2 className="w-4 h-4 mr-2" />
              Social
            </TabsTrigger>
          </TabsList>

          <TabsContent value="email" className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="recipient-email" className="text-white">
                  Recipient Email *
                </Label>
                <Input
                  id="recipient-email"
                  type="email"
                  placeholder="friend@email.com"
                  value={emailForm.recipientEmail}
                  onChange={(e) => setEmailForm(prev => ({ ...prev, recipientEmail: e.target.value }))}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  data-testid="input-recipient-email"
                />
              </div>

              <div>
                <Label htmlFor="sender-name" className="text-white">
                  Your Name (Optional)
                </Label>
                <Input
                  id="sender-name"
                  placeholder="Your name"
                  value={emailForm.senderName}
                  onChange={(e) => setEmailForm(prev => ({ ...prev, senderName: e.target.value }))}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  data-testid="input-sender-name"
                />
              </div>

              <div>
                <Label htmlFor="personal-message" className="text-white">
                  Personal Message (Optional)
                </Label>
                <Textarea
                  id="personal-message"
                  placeholder="Add a personal message..."
                  value={emailForm.message}
                  onChange={(e) => setEmailForm(prev => ({ ...prev, message: e.target.value }))}
                  className="bg-gray-800 border-gray-600 text-white mt-1"
                  rows={3}
                  data-testid="textarea-message"
                />
              </div>

              <Button 
                onClick={handleEmailShare} 
                disabled={isSharing || !emailForm.recipientEmail}
                className="w-full"
                data-testid="button-send-email"
              >
                {isSharing ? "Sending..." : "Send Email"}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="social" className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={() => handleSocialShare('facebook')}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
                data-testid="button-share-facebook"
              >
                <Facebook className="w-4 h-4" />
                Facebook
              </Button>

              <Button
                onClick={() => handleSocialShare('twitter')}
                className="flex items-center gap-2 bg-sky-500 hover:bg-sky-600"
                data-testid="button-share-twitter"
              >
                <Twitter className="w-4 h-4" />
                Twitter
              </Button>

              <Button
                onClick={() => handleSocialShare('instagram')}
                className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                data-testid="button-share-instagram"
              >
                <Instagram className="w-4 h-4" />
                Instagram
              </Button>

              <Button
                onClick={() => handleSocialShare('copy')}
                variant="outline"
                className="flex items-center gap-2 bg-gray-700 border-gray-600 hover:bg-gray-600"
                data-testid="button-copy-link"
              >
                <Copy className="w-4 h-4" />
                Copy Text
              </Button>
            </div>

            <p className="text-sm text-gray-400 text-center">
              Share your child's magical adventure and inspire other parents to create their own stories!
            </p>
          </TabsContent>
        </Tabs>

        <DialogClose asChild>
          <Button variant="outline" className="mt-4" data-testid="button-close-share">
            Close
          </Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}