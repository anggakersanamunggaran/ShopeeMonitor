import Layout from '../components/Layout'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export default function ProductsPage() {
  const products = [
    { id: 1, name: 'Product A', sku: 'SKU-001', stock: 150, price: 'Rp 50,000' },
    { id: 2, name: 'Product B', sku: 'SKU-002', stock: 85, price: 'Rp 75,000' },
    { id: 3, name: 'Product C', sku: 'SKU-003', stock: 12, price: 'Rp 100,000' },
    { id: 4, name: 'Product D', sku: 'SKU-004', stock: 0, price: 'Rp 45,000' },
  ]

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Products</h1>
          <Button>
            Sync Products
          </Button>
        </div>

        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => (
                <TableRow key={product.id}>
                  <TableCell className="font-medium">{product.name}</TableCell>
                  <TableCell className="text-muted-foreground">{product.sku}</TableCell>
                  <TableCell>
                    <span
                      className={`font-medium ${
                        product.stock === 0
                          ? 'text-red-500'
                          : product.stock < 20
                          ? 'text-yellow-500'
                          : 'text-green-500'
                      }`}
                    >
                      {product.stock}
                    </span>
                  </TableCell>
                  <TableCell>{product.price}</TableCell>
                  <TableCell>
                    {product.stock === 0 ? (
                      <Badge variant="destructive">Out of Stock</Badge>
                    ) : product.stock < 20 ? (
                      <Badge className="bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20">
                        Low Stock
                      </Badge>
                    ) : (
                      <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20">
                        In Stock
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    </Layout>
  )
}
