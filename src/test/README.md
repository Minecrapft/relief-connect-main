# QRelief Test Suite

## Test Structure

```
src/test/
├── setup.ts                    # Test environment setup
├── example.test.ts             # Example test
├── README.md                   # This file
├── utils/
│   └── feedback.test.ts        # Feedback utility tests (haptics/audio)
├── hooks/
│   ├── usePWA.test.ts         # PWA hook tests
│   └── useOfflineQueue.test.ts # Offline queue hook tests
├── lib/
│   └── utils.test.ts          # Utility function tests
├── components/
│   └── PWAInstallPrompt.test.tsx # Component tests
├── pages/
│   ├── Auth.validation.test.ts   # Auth form validation tests
│   └── BeneficiaryHome.test.tsx  # Beneficiary page tests
└── integration/
    └── auth-flow.test.tsx     # Auth flow integration tests
```

## Running Tests

```bash
# Run all tests once
npm test

# Run tests in watch mode (for development)
npm run test:watch

# Run specific test file
npx vitest run src/test/utils/feedback.test.ts

# Run tests with coverage
npx vitest run --coverage
```

## Test Categories

### 1. Unit Tests

**Feedback Utility** (`utils/feedback.test.ts`)
- Vibration API functionality
- Audio generation (success/error/warning sounds)
- Feature detection (haptics/audio support)
- Error handling

**Library Utils** (`lib/utils.test.ts`)
- `cn()` className merging with tailwind-merge
- Conditional classes
- Edge cases (null, undefined, empty)

### 2. Hook Tests

**usePWA** (`hooks/usePWA.test.ts`)
- Install prompt detection
- Online/offline status
- Event listener management
- Cleanup on unmount

**useOfflineQueue** (`hooks/useOfflineQueue.test.ts`)
- IndexedDB operations
- Sync functionality
- Conflict detection
- Offline queue management

### 3. Component Tests

**PWAInstallPrompt** (`components/PWAInstallPrompt.test.tsx`)
- Render states (installable, offline, dismissed)
- User interactions (install, dismiss)
- localStorage persistence

### 4. Page Tests

**Auth Validation** (`pages/Auth.validation.test.ts`)
- Sign in schema validation
- Sign up schema validation
- Edge cases (empty fields, invalid formats)
- Type coercion (household_size)

**BeneficiaryHome** (`pages/BeneficiaryHome.test.tsx`)
- Loading states
- Pending approval UI
- Rejected status UI
- Approved status with QR code

### 5. Integration Tests

**Auth Flow** (`integration/auth-flow.test.tsx`)
- Complete sign in flow
- Complete sign up flow
- Google OAuth integration
- Form validation feedback

## Writing New Tests

### Basic Test Structure

```typescript
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

describe("Component Name", () => {
  it("should do something", () => {
    // Arrange
    const mockFn = vi.fn();
    
    // Act
    render(<Component onClick={mockFn} />);
    fireEvent.click(screen.getByText("Click me"));
    
    // Assert
    expect(mockFn).toHaveBeenCalled();
  });
});
```

### Mocking Best Practices

1. **Mock at the top level** of your test file
2. **Clear mocks** in `beforeEach` to ensure test isolation
3. **Use `vi.mocked()`** for type-safe mocks
4. **Mock external dependencies** (supabase, browser APIs)

### Common Matchers

```typescript
// DOM assertions
expect(element).toBeInTheDocument();
expect(element).toHaveTextContent("Expected text");
expect(element).toBeDisabled();
expect(element).toHaveClass("expected-class");

// Function assertions
expect(mockFn).toHaveBeenCalled();
expect(mockFn).toHaveBeenCalledWith(expectedArgs);
expect(mockFn).toHaveBeenCalledTimes(2);

// Async assertions
await waitFor(() => {
  expect(element).toBeInTheDocument();
});
```

## Test Coverage Goals

- **Utils/Helpers**: 90%+ coverage
- **Hooks**: 80%+ coverage
- **Components**: 70%+ coverage
- **Pages**: 60%+ coverage
- **Integration**: Critical user flows

## Debugging Tests

```bash
# Run with verbose output
npx vitest run --reporter=verbose

# Run specific test by name
npx vitest run -t "should validate correct credentials"

# Debug mode
npx vitest run --inspect-brk
```

## Troubleshooting

### "window is not defined" errors
Add mocks to `setup.ts` or mock at test level.

### "matchMedia is not a function"
Already mocked in `setup.ts`.

### IndexedDB errors in tests
IndexedDB is mocked in `useOfflineQueue.test.ts` as an example.

### Supabase auth errors
Mock `@/integrations/supabase/client` at the top of test files.
