import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertCircle, ShoppingBag, Package, TrendingUp } from 'lucide-react';

interface ShopeeOAuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onContinue: () => void;
  isLoading: boolean;
  isMockMode: boolean;
}

export function ShopeeOAuthDialog({
  open,
  onOpenChange,
  onContinue,
  isLoading,
  isMockMode,
}: ShopeeOAuthDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Connect Your Shopee Shop</DialogTitle>
          <DialogDescription>
            {isMockMode ? (
              <span className="text-yellow-500 font-medium">
                ⚠️ TESTING MODE - No real Shopee credentials required
              </span>
            ) : (
              'You will be redirected to Shopee to authorize access'
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {isMockMode ? (
            <div className="rounded-lg border border-yellow-500/50 bg-yellow-500/10 p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-yellow-500 mt-0.5" />
                <div className="space-y-2 text-sm">
                  <p className="font-medium text-yellow-500">Testing Mode Enabled</p>
                  <p className="text-muted-foreground">
                    This will create a mock shop for development purposes. No real Shopee API
                    connection will be made. Perfect for testing the UI without credentials!
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                ShopeeMonitor Pro will request the following permissions:
              </p>

              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                    <ShoppingBag className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Order Information</p>
                    <p className="text-xs text-muted-foreground">
                      View and sync your orders
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                    <Package className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Product Information</p>
                    <p className="text-xs text-muted-foreground">
                      View and monitor your products
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                    <TrendingUp className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Shop Information</p>
                    <p className="text-xs text-muted-foreground">
                      Access shop details and statistics
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-blue-500/50 bg-blue-500/10 p-3">
                <p className="text-xs text-muted-foreground">
                  <strong className="text-foreground">Note:</strong> You can connect multiple
                  shops. ShopeeMonitor Pro will never modify your shop data without your
                  explicit permission.
                </p>
              </div>
            </>
          )}
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button onClick={onContinue} disabled={isLoading}>
            {isLoading
              ? 'Connecting...'
              : isMockMode
              ? 'Create Test Shop'
              : 'Continue to Shopee'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
