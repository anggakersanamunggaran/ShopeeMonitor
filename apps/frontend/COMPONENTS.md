# ShopeeMonitor Pro - UI Components Documentation

**Last Updated:** 2026-02-12
**UI Library:** shadcn/ui
**Theme:** Dark Mode (default)

---

## 🎨 Design System

### UI Component Library: shadcn/ui

Kami menggunakan **shadcn/ui** sebagai component library utama untuk seluruh aplikasi. shadcn/ui dipilih karena:

- ✅ **Accessible by default** - WCAG compliant
- ✅ **Customizable** - Full control dengan Tailwind CSS
- ✅ **Type-safe** - Full TypeScript support
- ✅ **Copy-paste friendly** - Components ada di codebase kita
- ✅ **Dark mode ready** - Built-in dark mode support

### Official Website
https://ui.shadcn.com

---

## 🌙 Dark Mode Configuration

### Default Theme
**Dark Mode** adalah tema default untuk better readability.

### Theme Provider
Located at: `src/components/ThemeProvider.tsx`

```tsx
import { ThemeProvider } from './components/ThemeProvider'

// Wrap app with ThemeProvider
<ThemeProvider defaultTheme="dark">
  <App />
</ThemeProvider>
```

### Theme Switching
```tsx
import { useTheme } from '@/components/ThemeProvider'

function Component() {
  const { theme, setTheme } = useTheme()

  // Change theme
  setTheme('dark')  // or 'light' or 'system'
}
```

### CSS Variables
All colors defined as CSS variables in `src/index.css`:

**Dark Mode Colors:**
```css
.dark {
  --background: 0 0% 3.9%;        /* #0a0a0a - Very dark background */
  --foreground: 0 0% 98%;         /* #fafafa - White text */
  --card: 0 0% 3.9%;              /* #0a0a0a - Dark cards */
  --border: 0 0% 14.9%;           /* #262626 - Dark borders */
  --primary: 0 0% 98%;            /* #fafafa - Primary color */
  --muted: 0 0% 14.9%;            /* #262626 - Muted backgrounds */
  --accent: 0 0% 14.9%;           /* #262626 - Accent backgrounds */
}
```

---

## 📦 Installed Components

### Core Components

| Component | Usage | File |
|-----------|-------|------|
| **Button** | All clickable actions | `src/components/ui/button.tsx` |
| **Card** | Content containers, KPI cards | `src/components/ui/card.tsx` |
| **Input** | Form inputs (email, password, text) | `src/components/ui/input.tsx` |
| **Label** | Form labels | `src/components/ui/label.tsx` |
| **Table** | Data tables | `src/components/ui/table.tsx` |
| **Badge** | Status indicators, tags | `src/components/ui/badge.tsx` |
| **Switch** | Toggle switches | `src/components/ui/switch.tsx` |

### Installing More Components

```bash
# Example: Add dropdown menu
npx shadcn@latest add dropdown-menu

# Example: Add dialog
npx shadcn@latest add dialog

# Example: Add toast notifications
npx shadcn@latest add toast
```

---

## 🎯 Usage Examples

### Button Component

```tsx
import { Button } from '@/components/ui/button'

// Primary button
<Button>Click me</Button>

// Secondary button
<Button variant="secondary">Secondary</Button>

// Outline button
<Button variant="outline">Outline</Button>

// Ghost button
<Button variant="ghost">Ghost</Button>

// Destructive button
<Button variant="destructive">Delete</Button>

// Full width
<Button className="w-full">Full Width</Button>
```

### Card Component

```tsx
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter
} from '@/components/ui/card'

<Card>
  <CardHeader>
    <CardTitle>Card Title</CardTitle>
    <CardDescription>Card description text</CardDescription>
  </CardHeader>
  <CardContent>
    <p>Card content goes here</p>
  </CardContent>
  <CardFooter>
    <Button>Action</Button>
  </CardFooter>
</Card>
```

### Input & Label

```tsx
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

<div className="space-y-2">
  <Label htmlFor="email">Email</Label>
  <Input
    id="email"
    type="email"
    placeholder="you@example.com"
  />
</div>
```

### Badge Component

```tsx
import { Badge } from '@/components/ui/badge'

// Default badge
<Badge>Default</Badge>

// Secondary badge
<Badge variant="secondary">Secondary</Badge>

// Outline badge
<Badge variant="outline">Outline</Badge>

// Destructive badge
<Badge variant="destructive">Error</Badge>

// Custom colors (for status)
<Badge className="bg-green-500/10 text-green-500">
  Completed
</Badge>
```

### Table Component

```tsx
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table'

<Table>
  <TableHeader>
    <TableRow>
      <TableHead>Name</TableHead>
      <TableHead>Status</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow>
      <TableCell>Product A</TableCell>
      <TableCell>Active</TableCell>
    </TableRow>
  </TableBody>
</Table>
```

### Switch Component

```tsx
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'

<div className="flex items-center space-x-2">
  <Switch id="airplane-mode" />
  <Label htmlFor="airplane-mode">Airplane Mode</Label>
</div>
```

---

## 🎨 Styling Guidelines

### Using Tailwind with shadcn/ui

All components use Tailwind CSS for styling. Common patterns:

```tsx
// Spacing
className="space-y-4"        // Vertical spacing
className="space-x-4"        // Horizontal spacing
className="gap-6"            // Grid/Flex gap

// Layout
className="flex items-center justify-between"
className="grid grid-cols-4 gap-6"

// Dark mode specific
className="bg-background"     // Uses CSS variable
className="text-foreground"   // Uses CSS variable
className="border"            // Uses --border color

// Responsive
className="grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
```

### Color System

Use CSS variables for consistency:

```tsx
// Background
bg-background       // Main background
bg-card             // Card background
bg-muted            // Muted background

// Text
text-foreground     // Primary text
text-muted-foreground // Secondary text

// Borders
border              // Uses --border color

// Primary actions
bg-primary text-primary-foreground

// Destructive actions
bg-destructive text-destructive-foreground
```

---

## 🏗️ Page Components Using shadcn/ui

### Login Page (`src/pages/LoginPage.tsx`)
- **Components:** Card, Input, Label, Button
- **Features:** Form layout, centered card, dark mode styling

### Register Page (`src/pages/RegisterPage.tsx`)
- **Components:** Card, Input, Label, Button
- **Features:** Multi-step form, validation ready

### Dashboard (`src/pages/DashboardPage.tsx`)
- **Components:** Card, Badge, lucide-react icons
- **Features:** KPI cards, stats grid, recent items lists

### Layout (`src/components/Layout.tsx`)
- **Components:** Button
- **Features:** Sidebar navigation with icons, dark mode

---

## 📝 Best Practices

### 1. Always Import from '@/components/ui'
```tsx
// ✅ Correct
import { Button } from '@/components/ui/button'

// ❌ Wrong
import Button from '../components/ui/button'
```

### 2. Use Semantic HTML
```tsx
// ✅ Correct
<form onSubmit={handleSubmit}>
  <Button type="submit">Submit</Button>
</form>

// ❌ Wrong
<div onClick={handleSubmit}>
  <Button>Submit</Button>
</div>
```

### 3. Consistent Spacing
```tsx
// ✅ Correct - Use space-y for vertical stacks
<div className="space-y-4">
  <Input />
  <Input />
  <Button />
</div>

// ❌ Wrong - Individual margins
<div>
  <Input className="mb-4" />
  <Input className="mb-4" />
  <Button />
</div>
```

### 4. Dark Mode First
Always test in dark mode first since it's the default.

### 5. Accessibility
- Always pair Label with Input
- Use semantic HTML elements
- Provide aria-labels where needed

---

## 🚀 Adding New Pages

When creating new pages, follow this pattern:

```tsx
import Layout from '../components/Layout'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function NewPage() {
  return (
    <Layout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">
          Page Title
        </h1>

        <Card>
          <CardHeader>
            <CardTitle>Section Title</CardTitle>
          </CardHeader>
          <CardContent>
            {/* Content here */}
          </CardContent>
        </Card>
      </div>
    </Layout>
  )
}
```

---

## 🔗 Resources

- **shadcn/ui Docs:** https://ui.shadcn.com
- **Tailwind CSS:** https://tailwindcss.com
- **Lucide Icons:** https://lucide.dev
- **Radix UI:** https://radix-ui.com (shadcn/ui uses this)

---

## 📊 Component Status

| Component | Status | Used In |
|-----------|--------|---------|
| Button | ✅ Active | All pages |
| Card | ✅ Active | Dashboard, Login, Register |
| Input | ✅ Active | Login, Register |
| Label | ✅ Active | Login, Register |
| Badge | ✅ Active | Dashboard |
| Table | ⏳ Ready | To be used in Products, Orders |
| Switch | ⏳ Ready | To be used in Settings |

---

**Note:** Semua components sudah configured untuk dark mode dan siap digunakan di seluruh aplikasi.
