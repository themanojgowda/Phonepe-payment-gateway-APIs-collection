# WooCommerce Integration - Visual Guide

## 🖼️ UI Component Layout

### 1. Navigation Menu

```
┌─────────────────────────────────────────┐
│ PhonePe PG Flow Tester                  │
├─────────────────────────────────────────┤
│                                         │
│ 🛍️ WooCommerce Store  ← NEW!           │
│                                         │
│ Standard Checkout                       │
│ Custom Checkout                         │
│ Payment Links                           │
│ Aggregators                             │
│ ... other flows ...                     │
│                                         │
└─────────────────────────────────────────┘
```

**Features:**
- Purple highlight when active
- Shopping bag emoji for quick recognition
- At top of navigation for easy access
- Smooth animation on click

---

### 2. WooCommerce Store Card

```
┌────────────────────────────────────────────────────────────┐
│ 🛍️  WooCommerce Store                                      │
│     Test PhonePe Payment Plugin                            │
├────────────────────────────────────────────────────────────┤
│                                                            │
│ Click below to open your WooCommerce store and test      │
│ the PhonePe payment gateway integration.                 │
│                                                            │
│ ┌──────────────────────────────────────────────────────┐ │
│ │ Store URL: http://localhost:8080                    │ │
│ │ [⚙️ Configure URL]                                  │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                            │
│ [→ Open WooCommerce Store]                              │
│                                                            │
│ ┌──────────────────────────────────────────────────────┐ │
│ │ ✓ Testing Checklist:                               │ │
│ │   • Browse products and add to cart                │ │
│ │   • Proceed to checkout                            │ │
│ │   • Select PhonePe as payment method               │ │
│ │   • Complete payment using PhonePe                 │ │
│ │   • Verify order status                            │ │
│ │   • Check webhook notifications                    │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

**Design Elements:**
- Gradient header (purple to blue)
- Shopping bag icon (48px)
- Clean typography hierarchy
- Green accent for checklist
- Large CTA button

---

### 3. URL Configuration Dialog

#### Display Mode (Default)
```
┌────────────────────────────────────────────────────┐
│ Store URL: http://localhost:8080  [⚙️ Configure]  │
└────────────────────────────────────────────────────┘
```

#### Input Mode (After Clicking Configure)
```
┌────────────────────────────────────────────────────┐
│ ┌────────────────────────────────────────────────┐ │
│ │ Enter store URL:                               │ │
│ │ http://localhost:8080                         │ │
│ └────────────────────────────────────────────────┘ │
│                                                    │
│ [Save URL]  [Cancel]                              │
└────────────────────────────────────────────────────┘
```

**Interaction:**
1. Click "⚙️ Configure URL" → shows input
2. Edit URL → click "Save URL"
3. URL saved to localStorage
4. Button changes to display mode
5. Can click again to edit

---

### 4. Button States

#### Primary CTA Button
```
┌─────────────────────────────────────────┐
│  → Open WooCommerce Store              │
│  (Purple gradient background)           │
│  (Full width)                           │
│  (Large padding)                        │
│  (Hover: Float up + shadow glow)        │
│  (Active: Float down)                   │
└─────────────────────────────────────────┘
```

#### Secondary Button
```
┌──────────────────────┐
│ ⚙️ Configure URL     │
│ (Light border)       │
│ (Hover: Background)  │
└──────────────────────┘
```

---

## 🎨 Color Scheme

```css
Primary Gradient:
  From: #9d5bd2 (WooCommerce Purple)
  To:   #6c5ce7 (PhonePe Purple)

Accents:
  Green:    #22c55e (Checklist items)
  Text:     #e7e8f5 (White on dark)
  Muted:    #9aa0c3 (Secondary text)
  Border:   #2a2d4a (Panel borders)
  Background: #16182e (Dark panel)
```

---

## 📐 Responsive Breakpoints

### Desktop (>900px)
```
┌─────────────┬────────────────────────────┐
│  Sidebar    │  WooCommerce Card          │
│  (240px)    │  (Full width with margin)  │
│             │                            │
│  🛍️ WooCommerce │                        │
│  Standard       │ [Beautiful Card]        │
│  Custom         │ [Large Button]          │
│  ...            │ [Full Checklist]        │
│                 │                        │
└─────────────┴────────────────────────────┘
```

### Tablet (600px - 900px)
```
┌──────────────────────────────┐
│  Sidebar (collapsible)       │
├──────────────────────────────┤
│  WooCommerce Card (full)     │
│  [Responsive button]         │
│  [Stacked layout]            │
└──────────────────────────────┘
```

### Mobile (<600px)
```
┌──────────────────┐
│ ☰ PhonePe PG    │ ← Hamburger menu
├──────────────────┤
│ WooCommerce Card │
│ (Full width)     │
│ [Full width btn] │
│ [Stacked items]  │
│                  │
│ [Testing Items]  │
│ Listed vertically│
└──────────────────┘
```

---

## 🔄 User Flow Diagram

```
PhonePe App Home
      ↓
Click "🛍️ WooCommerce Store"
      ↓
    ┌─────────────────────────────────┐
    │ WooCommerce Gateway Card Shows  │
    └─────────────────────────────────┘
      ↓
  ┌───────────────────┐
  │ User chooses:     │
  │ 1. Open directly  │
  │ 2. Configure URL  │
  └───────────────────┘
      ↓                    ↓
  [Open Store]      [Enter URL]
      ↓                    ↓
  New Tab Opens    [Save & Open]
      ↓                    ↓
  Store Opens ←───────────┘
      ↓
  Test Payment Flow
      ↓
  Return to PhonePe App
      ↓
  Check Events Panel & Logs
```

---

## 🎬 Interaction Sequences

### Sequence 1: First Time Use
```
1. Load PhonePe App
2. See "🛍️ WooCommerce Store" in sidebar
3. Click button
4. WooCommerce card appears
5. Default URL shown: http://localhost:8080
6. Click "→ Open WooCommerce Store"
7. Browser opens new tab with store
```

### Sequence 2: Change Store URL
```
1. Click "⚙️ Configure URL"
2. Input field appears
3. Clear current URL
4. Type: https://my-store.com
5. Click "Save URL"
6. URL saved to browser storage
7. Input hides, display mode returns
8. Click "→ Open WooCommerce Store"
9. Opens new store URL
```

### Sequence 3: Next Session
```
1. User closes browser
2. Later, reopens PhonePe App
3. Clicks "🛍️ WooCommerce Store"
4. Saved URL still there
5. Opens previous store immediately
   (Because of localStorage persistence)
```

---

## 📏 Component Dimensions

### Card Component
```
Width:   100% (responsive)
Height:  Auto (content-based)
Min Height: 400px
Padding: 24px

On Mobile:
Padding: 18px
Margin: 14px
Border Radius: 12px
```

### Header Section
```
Height: 80px
Background: Gradient
Icon Size: 48px
Font Sizes:
  h3: 24px (desktop), 20px (mobile)
  p: 13px
```

### Button
```
Height: 56px (large) / 44px (secondary)
Width: 100% (primary), auto (secondary)
Font Size: 16px / 13px
Border Radius: 10px / 8px
Padding: 18px 24px / 8px 14px
```

---

## 🎯 Accessibility Features

✅ **Keyboard Navigation**
- Tab to all buttons
- Enter/Space to activate
- Esc to close input dialog

✅ **Screen Readers**
- Semantic HTML (button, nav elements)
- Title attributes on icons
- aria-label where needed

✅ **Color Contrast**
- Text on background: 7:1 ratio
- Button text: White on colored
- Sufficient contrast for visibility

✅ **Touch Targets**
- Minimum 44px height (mobile)
- Adequate spacing between buttons
- Large tappable areas

---

## 🚀 Performance

### Optimization Implemented
```javascript
// Component optimization
- No unnecessary re-renders
- Memoization opportunities available
- LocalStorage (fast access)
- No external API calls on load

// Styling
- CSS variables for theming
- No CSS-in-JS (lighter bundle)
- Hardware-accelerated animations
- No render-blocking styles
```

### Bundle Impact
```
WooCommerceGateway.jsx:  ~2.5 KB
Added CSS:               ~4 KB
Import additions:        Minimal

Total increase: ~6.5 KB (gzipped: ~2 KB)
```

---

## 🔧 Developer Notes

### Props
- None (standalone component)

### State Variables
- `woocommerceUrl`: Input field value
- `showUrlInput`: Show/hide configuration
- `savedUrl`: Retrieved from localStorage

### Methods
- `handleUrlChange()`: Update input value
- `handleSaveUrl()`: Save to localStorage
- `handleOpenWooCommerce()`: Open in new tab

### Storage
- Key: `"woocommerce_url"`
- Type: String
- Expiry: None (persistent)

---

**Visual Guide Version**: 1.0  
**Last Updated**: September 2024
