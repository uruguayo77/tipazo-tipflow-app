# RADAR Technical Context & Preferences

## Primary Technology Stack

### Database & Backend
- **Primary Database**: Supabase PostgreSQL
- **Backend-as-a-Service**: Supabase (Auth, Storage, Real-time, Functions)
- **Database ORM**: Supabase Client SDK for TypeScript
- **Real-time**: Supabase Real-time subscriptions
- **Authentication**: Supabase Auth with Google OAuth

### Development Framework Preferences
- **AI Code Generation**: **Context7** - Primary coding assistant for code generation
- **Frontend Framework**: React 18 + TypeScript
- **Build Tool**: Vite
- **UI Framework**: Tailwind CSS + Shadcn/ui components
- **Mobile Development**: Capacitor for native mobile apps

## Development Guidelines

### Code Generation Standards
- **Always use Context7** for code writing and generation
- **Supabase-first approach** for all data operations
- **TypeScript strict mode** for type safety
- **Component-based architecture** following React best practices

### Database Approach
- **Supabase RLS (Row Level Security)** for data security
- **Real-time subscriptions** for live data updates
- **Optimistic updates** for better UX
- **Atomic operations** for data consistency

### API Integration Patterns
- **Supabase Client SDK** as primary data access layer
- **Custom hooks** for data fetching (useIncidents, useCommunity, etc.)
- **Error handling** with proper user feedback
- **Loading states** for all async operations

## Architecture Principles

### Data Flow
1. **UI Components** → Custom Hooks → Supabase Client → Database
2. **Real-time updates** via Supabase subscriptions
3. **State management** through React Context + Custom Hooks
4. **Error boundaries** for graceful error handling

### Code Organization
- **Feature-based structure** (components, hooks, services per feature)
- **Shared utilities** in dedicated directories
- **Type definitions** in centralized types folder
- **Supabase integration** in dedicated services

### Development Workflow with Memory Bank
- **VAN Mode**: Project analysis with Context7 + Supabase considerations
- **PLAN Mode**: Technical planning accounting for Supabase capabilities
- **CREATIVE Mode**: Architecture design leveraging Supabase features
- **IMPLEMENT Mode**: Code generation using Context7 + Supabase integration
- **REFLECT Mode**: Review with focus on Supabase best practices

## Code Generation Preferences

### Context7 Usage Guidelines
- **Generate complete components** with proper TypeScript types
- **Include Supabase integration** in generated code
- **Follow established patterns** from existing RADAR codebase
- **Implement error handling** and loading states
- **Generate test-ready code** with proper structure

### Supabase Integration Patterns
- **Use existing Supabase client** from `src/integrations/supabase/client.ts`
- **Leverage existing types** from `src/integrations/supabase/types.ts`
- **Follow RLS policies** established in existing migrations
- **Use real-time subscriptions** for live data features
- **Implement proper error handling** for Supabase operations

## Quality Standards

### Code Quality with Context7
- **TypeScript strict compliance**
- **React best practices** (hooks rules, component patterns)
- **Accessibility considerations** (ARIA labels, keyboard navigation)
- **Performance optimization** (React.memo, useMemo, useCallback)
- **Mobile-first responsive design**

### Supabase Best Practices
- **Efficient queries** with proper indexing
- **Batch operations** where appropriate
- **Connection pooling** awareness
- **Security-first approach** with RLS
- **Optimistic UI updates** with rollback on error

This technical context ensures all Memory Bank modes will generate code that aligns with RADAR's established architecture and tooling preferences. 