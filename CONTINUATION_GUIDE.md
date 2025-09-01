# OnlyWorks - Complete File Architecture & Continuation Guide

## Current Project Status: 85/116 files (73% Complete)

```
onlyworks/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   │   └── page.tsx ✅ DONE
│   │   ├── signup/
│   │   │   └── page.tsx ✅ DONE
│   │   └── layout.tsx ✅ DONE
│   ├── (dashboard)/
│   │   ├── dashboard/
│   │   │   └── page.tsx ✅ DONE
│   │   ├── tracker/
│   │   │   └── page.tsx ✅ DONE
│   │   ├── tasks/
│   │   │   └── page.tsx ✅ DONE
│   │   ├── reports/
│   │   │   └── page.tsx ✅ DONE
│   │   ├── history/
│   │   │   └── page.tsx ✅ DONE
│   │   ├── settings/
│   │   │   └── page.tsx ✅ DONE
│   │   └── layout.tsx ✅ DONE
│   ├── api/
│   │   ├── auth/
│   │   │   ├── callback/
│   │   │   │   └── route.ts ✅ DONE
│   │   │   ├── signout/
│   │   │   │   └── route.ts ✅ DONE
│   │   │   └── session/
│   │   │       └── route.ts ✅ DONE
│   │   ├── screenshots/
│   │   │   ├── upload/
│   │   │   │   └── route.ts ✅ DONE
│   │   │   └── analyze/
│   │   │       └── route.ts ✅ DONE
│   │   ├── tasks/
│   │   │   └── elaborate/
│   │   │       └── route.ts ✅ DONE
│   │   ├── reports/
│   │   │   ├── generate/
│   │   │   │   └── route.ts ✅ DONE
│   │   │   └── export/
│   │   │       └── route.ts ✅ DONE
│   │   ├── subscription/
│   │   │   ├── create-checkout/
│   │   │   │   └── route.ts ❌ TODO (Priority 3)
│   │   │   ├── create-portal/
│   │   │   │   └── route.ts ❌ TODO (Priority 3)
│   │   │   └── webhook/
│   │   │       └── route.ts ❌ TODO (Priority 3)
│   │   └── analytics/
│   │       └── track/
│   │           └── route.ts ❌ TODO (Priority 4)
│   ├── globals.css ✅ DONE
│   ├── layout.tsx ✅ DONE
│   └── page.tsx ✅ DONE
├── components/
│   ├── ui/
│   │   ├── button.tsx ✅ DONE
│   │   ├── card.tsx ✅ DONE
│   │   ├── dialog.tsx ✅ DONE
│   │   ├── dropdown.tsx ✅ DONE
│   │   ├── input.tsx ✅ DONE
│   │   ├── skeleton.tsx ✅ DONE
│   │   ├── toast.tsx ✅ DONE
│   │   ├── tooltip.tsx ✅ DONE
│   │   ├── calendar.tsx ✅ DONE
│   │   ├── popover.tsx ✅ DONE
│   │   ├── progress.tsx ✅ DONE
│   │   ├── badge.tsx ✅ DONE
│   │   ├── radio-group.tsx ✅ DONE
│   │   ├── label.tsx ✅ DONE
│   │   ├── tabs.tsx ✅ DONE
│   │   ├── alert.tsx ✅ DONE
│   │   ├── avatar.tsx ✅ DONE
│   │   ├── separator.tsx ✅ DONE
│   │   ├── scroll-area.tsx ✅ DONE
│   │   ├── switch.tsx ✅ DONE
│   │   ├── slider.tsx ✅ DONE
│   │   ├── select.tsx ✅ DONE
│   │   ├── form.tsx ✅ DONE
│   │   ├── table.tsx ✅ DONE
│   │   ├── chart.tsx ✅ DONE
│   │   ├── command.tsx ✅ DONE
│   │   ├── sheet.tsx ✅ DONE
│   │   └── textarea.tsx ❌ TODO (Priority 2)
│   ├── dashboard/
│   │   ├── productivity-chart.tsx ✅ DONE
│   │   ├── stats-card.tsx ✅ DONE
│   │   ├── activity-timeline.tsx ✅ DONE
│   │   └── quick-actions.tsx ✅ DONE
│   ├── tracker/
│   │   ├── screen-recorder.tsx ✅ DONE
│   │   ├── recording-controls.tsx ✅ DONE
│   │   ├── productivity-indicator.tsx ✅ DONE
│   │   └── screenshot-preview.tsx ✅ DONE
│   ├── reports/
│   │   ├── report-filters.tsx ✅ DONE
│   │   ├── productivity-graph.tsx ✅ DONE
│   │   ├── insights-panel.tsx ✅ DONE
│   │   └── export-dialog.tsx ✅ DONE
│   ├── history/
│   │   ├── session-list.tsx ❌ TODO (Priority 1)
│   │   ├── screenshot-gallery.tsx ❌ TODO (Priority 1)
│   │   └── activity-calendar.tsx ❌ TODO (Priority 1)
│   ├── settings/
│   │   ├── profile-form.tsx ❌ TODO (Priority 1)
│   │   ├── subscription-card.tsx ❌ TODO (Priority 1)
│   │   ├── privacy-settings.tsx ❌ TODO (Priority 1)
│   │   └── notification-settings.tsx ❌ TODO (Priority 1)
│   └── shared/
│       ├── navbar.tsx ✅ DONE
│       ├── sidebar.tsx ✅ DONE
│       ├── footer.tsx ✅ DONE
│       └── theme-toggle.tsx ✅ DONE
├── lib/
│   ├── supabase/
│   │   ├── client.ts ✅ DONE
│   │   ├── server.ts ✅ DONE
│   │   └── middleware.ts ✅ DONE
│   ├── hooks/
│   │   ├── use-user.ts ✅ DONE
│   │   ├── use-session.ts ✅ DONE
│   │   ├── use-recording.ts ✅ DONE
│   │   ├── use-screenshot.ts ✅ DONE
│   │   ├── use-realtime.ts ✅ DONE
│   │   ├── use-subscription.ts ✅ DONE
│   │   ├── use-task.ts ❌ TODO (Priority 2)
│   │   ├── use-report.ts ❌ TODO (Priority 2)
│   │   └── use-analytics.ts ❌ TODO (Priority 2)
│   ├── recording/
│   │   ├── screen-capture.ts ✅ DONE
│   │   ├── screenshot-processor.ts ✅ DONE
│   │   └── storage-manager.ts ✅ DONE
│   ├── ai/
│   │   ├── gemini-client.ts ✅ DONE
│   │   ├── prompt-templates.ts ❌ TODO (Priority 3)
│   │   └── task-analyzer.ts ❌ TODO (Priority 3)
│   ├── auth/
│   │   ├── helpers.ts ✅ DONE
│   │   └── providers.ts ❌ TODO (Priority 4)
│   ├── analytics/
│   │   ├── helpers.ts ✅ DONE
│   │   ├── tracker.ts ❌ TODO (Priority 3)
│   │   └── export.ts ❌ TODO (Priority 3)
│   ├── utils/
│   │   ├── format.ts ❌ TODO (Priority 4)
│   │   ├── validators.ts ❌ TODO (Priority 2)
│   │   └── helpers.ts ❌ TODO (Priority 4)
│   ├── stripe/
│   │   └── config.ts ❌ TODO (Priority 3)
│   ├── utils.ts ✅ DONE (You already have this)
│   └── constants.ts ✅ DONE
├── supabase/
│   ├── functions/
│   │   ├── process-screenshot/
│   │   │   └── index.ts ✅ DONE
│   │   ├── generate-report/
│   │   │   └── index.ts ✅ DONE
│   │   ├── send-notification/
│   │   │   └── index.ts ✅ DONE
│   │   ├── calculate-productivity/
│   │   │   └── index.ts ✅ DONE
│   │   ├── cleanup-storage/
│   │   │   └── index.ts ✅ DONE
│   │   └── process-batch/
│   │       └── index.ts ✅ DONE
│   └── migrations/
│       ├── 001_initial_schema.sql ✅ DONE
│       ├── 002_storage_buckets.sql ❌ TODO (Priority 1)
│       └── 003_rls_policies.sql ❌ TODO (Priority 1)
├── types/
│   ├── database.ts ✅ DONE
│   ├── api.ts ❌ TODO (Priority 2)
│   └── analytics.ts ❌ TODO (Priority 2)
├── public/
│   └── (assets) ❌ TODO (Priority 5)
├── workers/
│   └── screenshot-worker.js ❌ TODO (Priority 4)
├── tests/
│   └── (test files) ❌ TODO (Priority 5)
├── .env.local ✅ DONE
├── .gitignore ✅ DONE
├── next.config.js ✅ DONE
├── package.json ✅ DONE
├── postcss.config.js ✅ DONE
├── tailwind.config.ts ✅ DONE
├── tsconfig.json ✅ DONE
└── middleware.ts ✅ DONE
```

## Detailed Continuation Instructions

### HOW TO CONTINUE IN A NEW CHAT:

1. **Start the new chat with this exact prompt:**
```
I'm continuing to build the OnlyWorks productivity tracking platform. We're at 73% completion (85/116 files done). I need to continue creating the remaining files in priority order. Here's what's been completed and what's remaining:

[PASTE THE FILE ARCHITECTURE ABOVE]

Let's continue with Priority 1 files first.
```

2. **Priority Order for Remaining Files:**

### PRIORITY 1 - Critical UI Components (8 files)
These are referenced by existing components and MUST be created next:
```
1. components/ui/textarea.tsx
2. components/history/session-list.tsx
3. components/history/screenshot-gallery.tsx
4. components/history/activity-calendar.tsx
5. components/settings/profile-form.tsx
6. components/settings/subscription-card.tsx
7. components/settings/privacy-settings.tsx
8. components/settings/notification-settings.tsx
```

### PRIORITY 2 - Database & Types (7 files)
Essential for data integrity:
```
9. supabase/migrations/002_storage_buckets.sql
10. supabase/migrations/003_rls_policies.sql
11. lib/hooks/use-task.ts
12. lib/hooks/use-report.ts
13. lib/hooks/use-analytics.ts
14. types/api.ts
15. types/analytics.ts
16. lib/utils/validators.ts
```

### PRIORITY 3 - Monetization & AI (7 files)
Revenue and advanced features:
```
17. app/api/subscription/create-checkout/route.ts
18. app/api/subscription/create-portal/route.ts
19. app/api/subscription/webhook/route.ts
20. lib/stripe/config.ts
21. lib/ai/prompt-templates.ts
22. lib/ai/task-analyzer.ts
23. lib/analytics/tracker.ts
24. lib/analytics/export.ts
```

### PRIORITY 4 - Supporting Files (4 files)
Nice to have:
```
25. app/api/analytics/track/route.ts
26. lib/auth/providers.ts
27. lib/utils/format.ts
28. lib/utils/helpers.ts
29. workers/screenshot-worker.js
```

### PRIORITY 5 - Assets & Tests (2 areas)
Final polish:
```
30. public/ (logos, icons, images)
31. tests/ (unit and integration tests)
```

## IMPORTANT PATTERNS TO MAINTAIN:

### 1. **Component Pattern:**
```typescript
// Always include these sections:
- Base component with forwardRef
- Variants using cva
- Custom specialized versions
- Loading states
- Empty states
- TypeScript interfaces
```

### 2. **Hook Pattern:**
```typescript
// Standard structure:
- State management
- Supabase queries
- Error handling
- Loading states
- Return object with data, methods, and status
```

### 3. **API Route Pattern:**
```typescript
// Always include:
- Auth check
- Request validation
- Error handling with proper status codes
- TypeScript types
- Rate limiting consideration
```

### 4. **Import Paths:**
```typescript
// Use these exact paths:
'@/lib/...'     // for lib files
'@/components/...' // for components
'@/types/...'    // for types
'@/app/...'      // for app files
```

## DEPENDENCIES TO REMEMBER:

```json
{
  "dependencies": {
    "@radix-ui/react-*": "latest",
    "@supabase/supabase-js": "^2.x",
    "recharts": "^2.x",
    "react-hook-form": "^7.x",
    "date-fns": "^2.x",
    "class-variance-authority": "latest",
    "clsx": "latest",
    "tailwind-merge": "latest",
    "lucide-react": "latest",
    "cmdk": "latest",
    "@google/generative-ai": "latest",
    "stripe": "latest"
  }
}
```

## DESIGN SYSTEM RULES:

1. **Colors:** Use CSS variables (--primary, --secondary, etc.)
2. **Spacing:** Use Tailwind classes (p-4, m-2, etc.)
3. **Typography:** text-xs, text-sm, text-base, text-lg, text-xl, text-2xl
4. **Borders:** Always use `border` class with rounded-md or rounded-lg
5. **Shadows:** Use shadow-sm, shadow-md, shadow-lg
6. **States:** hover:, focus:, disabled:, data-[state=selected]:

## COPY-PASTE PROMPT FOR NEXT FILE:

```
Create the next file: components/ui/textarea.tsx

This should be a textarea component that follows the same pattern as our input component. It should:
1. Use forwardRef
2. Support all standard textarea props
3. Have variants for different states (default, error, disabled)
4. Include character count option
5. Support auto-resize option
6. Have proper TypeScript types
7. Follow our existing design system

Use the same styling approach as the input component.
```

## TESTING CHECKLIST:

After creating each file, verify:
- [ ] TypeScript compiles without errors
- [ ] All imports are correct
- [ ] Component exports match what's imported elsewhere
- [ ] Follows established patterns
- [ ] Has proper error handling
- [ ] Includes loading states where appropriate

## FINAL NOTES:

- The project is **73% complete**
- Core functionality is working
- Focus on Priority 1 & 2 files to reach MVP
- Priority 3 adds monetization (important for revenue)
- Priority 4 & 5 are polish

**Critical**: When continuing, ALWAYS check if a component imports something that doesn't exist yet and create those dependencies first.

Save this document as `CONTINUATION_GUIDE.md` in your project root.