# Personal Finance MVP - Design Guidelines

## Design Approach

**Selected System:** Material Design with Tailwind implementation
**Rationale:** Material Design excels at data-dense applications with clear hierarchy, strong visual feedback for user actions, and comprehensive form patterns - perfect for financial dashboards and complex data visualization.

## Core Design Principles

1. **Data Clarity First:** Every design decision prioritizes readability and comprehension of financial information
2. **Predictable Navigation:** Consistent patterns across all views for quick familiarity
3. **Progressive Disclosure:** Show essential data upfront, details on demand
4. **Action-Oriented:** Clear paths to add accounts, rules, bills, and goals

---

## Layout System

### Spacing Primitives
Use Tailwind units: **2, 4, 6, 8, 12, 16** for consistency
- Micro-spacing (2, 4): Component internals, tight groupings
- Standard spacing (6, 8): Between related elements, card padding
- Section spacing (12, 16): Between distinct UI sections

### App Shell Structure
```
┌─────────────────────────────────────┐
│ Top Navigation Bar (h-16)           │ 
├──────┬──────────────────────────────┤
│ Side │ Main Content Area            │
│ Nav  │ (max-w-7xl mx-auto px-6)    │
│(w-64)│                              │
│      │                              │
└──────┴──────────────────────────────┘
```

**Sidebar Navigation:**
- Fixed width: w-64
- Vertical list of navigation items
- Icons + labels (Heroicons)
- Active state highlighting
- Sections: Dashboard, Accounts, Income, Bills, Goals, Forecast

**Main Content:**
- Max width: max-w-7xl for readability
- Horizontal padding: px-6 (desktop), px-4 (mobile)
- Vertical spacing: py-8 between major sections

---

## Typography

**Font Family:** Inter (Google Fonts) - exceptional readability for financial data

**Hierarchy:**
- Page Titles: text-3xl font-bold
- Section Headers: text-xl font-semibold
- Card Titles: text-lg font-medium
- Body Text: text-base font-normal
- Labels/Captions: text-sm font-medium
- Financial Values: font-mono for number alignment
- Large Numbers (balances): text-2xl font-bold font-mono

---

## Component Library

### Dashboard Cards
- Rounded corners: rounded-lg
- Padding: p-6
- Shadow: shadow-md
- Border width: border (subtle)
- Grid layout: grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6

**Account Summary Cards:**
- Account name (text-lg font-semibold)
- Institution name (text-sm)
- Balance (text-2xl font-bold font-mono)
- Account type badge (rounded-full px-3 py-1 text-xs)

### Forms
**Input Fields:**
- Height: h-12
- Padding: px-4
- Border: border-2 (increased for clarity)
- Rounded: rounded-md
- Label above: text-sm font-medium mb-2

**Select Dropdowns:**
- Match input styling
- Chevron icon indicator

**Form Sections:**
- Grouped with fieldset/legend patterns
- Spacing between fields: space-y-4
- Form width: max-w-2xl

### Data Tables
- Full width with horizontal scroll on mobile
- Row padding: py-4 px-6
- Header: font-semibold with subtle bottom border
- Zebra striping for easier scanning
- Right-aligned numeric columns

### Chart Containers
- Height: h-80 for standard charts, h-96 for forecast
- Padding: p-6
- Recharts responsive containers
- Clear axis labels and legends

### Buttons
**Primary Actions:**
- Height: h-12
- Padding: px-6
- Rounded: rounded-md
- Font: text-base font-semibold

**Secondary Actions:**
- Same dimensions
- Border variant

**Icon Buttons:**
- Square: w-10 h-10
- Rounded: rounded-md

### Navigation
**Top Bar:**
- App title/logo (text-xl font-bold)
- User menu (right-aligned)
- Notification indicator

**Sidebar Items:**
- Padding: px-4 py-3
- Rounded: rounded-md (when active)
- Icon + text layout (flex items-center gap-3)
- Hover state with subtle background

### Setup Wizard
**Multi-step Flow:**
- Progress indicator at top (numbered steps)
- Single card centered: max-w-2xl mx-auto
- Step content with generous spacing
- Previous/Next buttons at bottom
- "Skip" option where appropriate

### Modals/Dialogs
- Centered overlay: max-w-lg
- Padding: p-8
- Rounded: rounded-xl
- Shadow: shadow-2xl
- Close button: top-right positioned

### Badges & Status Indicators
- Rounded: rounded-full
- Padding: px-3 py-1
- Font: text-xs font-semibold uppercase tracking-wide
- Account types, bill frequencies, goal status

### Empty States
- Centered content with icon
- Descriptive text (text-base)
- Clear CTA button
- Generous padding: py-16

---

## Page-Specific Layouts

### Dashboard
- Top row: Quick stats cards (3-column on desktop)
- Account overview section
- Recent activity timeline
- Upcoming bills widget

### Forecast Page
- Time period selector (tabs: 30/60/90 days)
- Large chart area (h-96)
- Daily breakdown table below
- Summary metrics sidebar

### Accounts List
- Grid of account cards
- "Add Account" card with dashed border
- Filter/sort controls at top

### Bills/Income Management
- List view with table
- Quick-add form in sidebar or modal
- Frequency indicators clearly visible

---

## Responsive Behavior

**Breakpoints:**
- Mobile: base (< 768px) - stack all columns, hide sidebar (hamburger menu)
- Tablet: md (768px+) - 2-column grids, collapsible sidebar
- Desktop: lg (1024px+) - full 3-column layouts, persistent sidebar

**Mobile Adjustments:**
- Reduce h-12 inputs to h-10
- Decrease chart heights by 25%
- Stack all form fields
- Bottom navigation bar option

---

## Icons

**Library:** Heroicons (outline for navigation, solid for status indicators)

**Usage:**
- Navigation: 20px icons
- Cards: 24px icons
- Buttons: 16px icons
- Status badges: 14px icons

---

## Accessibility

- All inputs have associated labels (not placeholders)
- Focus states: ring-2 ring-offset-2
- Keyboard navigation throughout
- ARIA labels on icon-only buttons
- Sufficient contrast ratios
- Form validation messaging clearly visible