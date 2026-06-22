import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { ShopeeOAuthDialog } from '../components/ShopeeOAuthDialog'
import { useShopeeOAuth } from '../hooks/useShopeeOAuth'
import { shopsApi } from '../lib/api'
import { Plus, Trash2, AlertCircle } from 'lucide-react'

interface Shop {
  id: string
  shopeeShopId: string
  shopName: string
  isActive: boolean
  lastSyncedAt: string | null
  tokenExpiresAt: string
  createdAt: string
}

export default function SettingsPage() {
  const [shops, setShops] = useState<Shop[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)

  const { startOAuth, isLoading: isConnecting, error, isMockMode, clearError } = useShopeeOAuth(() => {
    fetchShops()
    setDialogOpen(false)
  })

  useEffect(() => {
    fetchShops()
  }, [])

  const fetchShops = async () => {
    try {
      const data = await shopsApi.getShops()
      setShops(data)
    } catch (error) {
      console.error('Failed to fetch shops:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleConnectShop = () => {
    clearError()
    setDialogOpen(true)
  }

  const handleContinue = () => {
    startOAuth()
  }

  const handleDeleteShop = async (shopId: string) => {
    if (!confirm('Are you sure you want to delete this shop?')) return

    try {
      await shopsApi.deleteShop(shopId)
      setShops(shops.filter(s => s.id !== shopId))
    } catch (error) {
      console.error('Failed to delete shop:', error)
      alert('Failed to delete shop')
    }
  }

  return (
    <Layout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Settings</h1>

        {/* Mock Mode Badge */}
        {isMockMode && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Testing Mode Enabled</AlertTitle>
            <AlertDescription>
              You are in testing mode. Mock shops can be created without real Shopee credentials.
            </AlertDescription>
          </Alert>
        )}

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Connection Failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Shopee Connection */}
        <Card>
          <CardHeader>
            <CardTitle>Shopee Connection</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? (
              <p className="text-muted-foreground">Loading shops...</p>
            ) : shops.length > 0 ? (
              <>
                {shops.map((shop) => (
                  <div key={shop.id} className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div>
                      <p className="font-medium">{shop.shopName || 'Unnamed Shop'}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge className={shop.isActive ? "bg-green-500/10 text-green-500" : "bg-gray-500/10 text-gray-500"}>
                          {shop.isActive ? 'Connected' : 'Inactive'}
                        </Badge>
                        <span className="text-sm text-muted-foreground">Shop ID: {shop.shopeeShopId}</span>
                      </div>
                      {shop.lastSyncedAt && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Last synced: {new Date(shop.lastSyncedAt).toLocaleString()}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteShop(shop.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </>
            ) : (
              <div className="text-center py-6">
                <p className="text-muted-foreground mb-4">No shops connected yet</p>
              </div>
            )}
            <Button onClick={handleConnectShop}>
              <Plus className="h-4 w-4 mr-2" />
              Connect Shopee Shop
            </Button>
          </CardContent>
        </Card>

        {/* Sync Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Sync Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Auto Sync Orders</p>
                <p className="text-sm text-muted-foreground">Automatically sync orders every 5 minutes</p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Auto Sync Products</p>
                <p className="text-sm text-muted-foreground">Automatically sync products daily</p>
              </div>
              <Switch defaultChecked />
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Low Stock Alerts</p>
                <p className="text-sm text-muted-foreground">Get notified when products are low on stock</p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Order Notifications</p>
                <p className="text-sm text-muted-foreground">Get notified for new orders</p>
              </div>
              <Switch />
            </div>
          </CardContent>
        </Card>

        {/* OAuth Dialog */}
        <ShopeeOAuthDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          onContinue={handleContinue}
          isLoading={isConnecting}
          isMockMode={isMockMode}
        />
      </div>
    </Layout>
  )
}
