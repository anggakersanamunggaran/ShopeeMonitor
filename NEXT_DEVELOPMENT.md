# Next Development Requirements

## UI/UX Requirements from User

### 1. **Use shadcn/ui Components**
User wants to use shadcn/ui component library instead of plain Tailwind components.

**Implementation Steps:**
```bash
cd apps/frontend

# Install shadcn/ui CLI
npx shadcn-ui@latest init

# Add components as needed:
npx shadcn-ui@latest add button
npx shadcn-ui@latest add card
npx shadcn-ui@latest add table
npx shadcn-ui@latest add form
npx shadcn-ui@latest add input
npx shadcn-ui@latest add select
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add toast
```

**Benefits:**
- Pre-built, accessible components
- Consistent design system
- Better UX out of the box
- Customizable with Tailwind

### 2. **Dark Mode Theme**
User wants dark mode as the primary theme for better readability.

**Implementation Steps:**

1. **Configure Tailwind for dark mode:**
```js
// tailwind.config.js
module.exports = {
  darkMode: 'class', // or 'media' for system preference
  // ... rest of config
}
```

2. **Add dark mode provider:**
```tsx
// src/providers/ThemeProvider.tsx
import { createContext, useContext, useEffect, useState } from 'react'

type Theme = 'dark' | 'light' | 'system'

const ThemeProviderContext = createContext<{
  theme: Theme
  setTheme: (theme: Theme) => void
}>({
  theme: 'dark',
  setTheme: () => null,
})

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('dark')

  useEffect(() => {
    const root = window.document.documentElement
    root.classList.remove('light', 'dark')
    root.classList.add(theme)
  }, [theme])

  return (
    <ThemeProviderContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeProviderContext.Provider>
  )
}

export const useTheme = () => useContext(ThemeProviderContext)
```

3. **Update color scheme for dark mode:**
```css
/* src/index.css */
@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    /* ... light mode colors */
  }

  .dark {
    --background: 222.2 84% 4.9%;
    --foreground: 210 40% 98%;
    /* ... dark mode colors */
  }
}
```

4. **Update all components to use dark mode classes:**
- Background: `bg-gray-50` → `bg-gray-900 dark:bg-gray-950`
- Text: `text-gray-900` → `text-gray-100 dark:text-gray-50`
- Borders: `border-gray-200` → `border-gray-700 dark:border-gray-800`
- Cards: `bg-white` → `bg-gray-800 dark:bg-gray-900`

### 3. **Color Palette for Dark Mode**
```
Background: #0a0a0a (very dark)
Cards/Surface: #1a1a1a (dark gray)
Borders: #2a2a2a (medium gray)
Text Primary: #ffffff (white)
Text Secondary: #a0a0a0 (light gray)
Accent: #3b82f6 (blue)
Success: #10b981 (green)
Warning: #f59e0b (orange)
Error: #ef4444 (red)
```

### 4. **Components to Rebuild with shadcn/ui**

**Priority Order:**

1. **Authentication Pages**
   - Login form with shadcn/ui Input, Button, Card
   - Register form with validation
   - Better form error handling

2. **Dashboard**
   - Card components for KPI stats
   - Better charts (maybe recharts integration)
   - Skeleton loading states

3. **Data Tables**
   - Use shadcn/ui Table component
   - Add sorting, filtering, pagination
   - Better mobile responsiveness

4. **Forms & Inputs**
   - All forms use shadcn/ui components
   - Consistent validation styling
   - Better error messages

5. **Navigation**
   - Dark mode toggle button
   - Better sidebar with shadcn/ui components
   - User avatar/profile dropdown

### 5. **Additional Features to Add**

1. **Loading States**
   - Skeleton loaders for tables
   - Loading spinners
   - Progress indicators

2. **Toast Notifications**
   - Success/error messages
   - API call feedback
   - Stock alerts

3. **Dialogs/Modals**
   - Confirmation dialogs
   - Detail views
   - Settings modals

4. **Better Accessibility**
   - Keyboard navigation
   - Screen reader support
   - Focus management

## Current Status

### ✅ What's Done
- Basic React + Vite + TypeScript setup
- 7 pages created with basic UI
- Tailwind CSS configured
- React Router configured
- Dev server running on port 5173

### 🚧 What's Next
1. Install shadcn/ui
2. Configure dark mode
3. Rebuild components with shadcn/ui
4. Implement dark color scheme
5. Add loading states
6. Add toast notifications

## Notes
- Keep current page structure
- Just replace components, not architecture
- Dark mode should be default
- Add theme toggle for user preference
- Focus on readability and accessibility

---

**Saved:** 2026-02-12
**User Preference:** shadcn/ui + Dark Mode
**Status:** Ready for next development session
