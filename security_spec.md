# Security Specification — Tax Saving Assistant

## 1. Data Invariants
1. **Strict Ownership Isolation (PII Protection):** `/users/{userId}` stores private taxpayer email and display name. Only the authenticated, email-verified user whose `request.auth.uid == userId` can read, create, or update their profile. Cross-user reads and collection listings are denied.
2. **Subcollection Master Gate:** Every `/users/{userId}/taxPlans/{planId}` document belongs exclusively to `userId` (`ownerId == userId == request.auth.uid`). Creating a plan requires an existing parent `/users/{userId}` profile document (`exists(...)`).
3. **Strict Schema & No Shadow Fields:** Every `create` verifies `keys().hasAll(...)` and `keys().hasOnly(...)`. Every `update` wraps `isValid[Entity](incoming())` and uses `incoming().diff(existing()).affectedKeys().hasOnly(...)`.
4. **Numeric & String Bounds:** All financial amounts are bounded to `[0, 500000000]` INR, preventing negative tax poisoning or overflow abuse. All string fields carry explicit `.size()` constraints synced with `firebase-blueprint.json`.
5. **Immutable Identity & Server Timestamps:** `uid`, `email`, `ownerId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
6. **Verified Accounts Only:** Standard writes require `request.auth.token.email_verified == true`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Cross-user profile read:** Authenticated User B calls `get /users/userA` → `PERMISSION_DENIED`.
2. **Unverified email write:** Authenticated user with `email_verified: false` attempts `create /users/userA` → `PERMISSION_DENIED`.
3. **Spoofed ownerId on create:** User A creates `/users/userA/taxPlans/p1` with `ownerId: "userB"` → `PERMISSION_DENIED`.
4. **Ghost/shadow field injection:** User A creates `/users/userA` with extra field `isAdmin: true` → `PERMISSION_DENIED`.
5. **Invalid document ID poisoning:** User A creates `/users/userA/taxPlans/invalid$id!with*badchars` → `PERMISSION_DENIED`.
6. **Oversized planName (DoS):** User A creates a tax plan with a 500-char `planName` → `PERMISSION_DENIED`.
7. **Negative salary poisoning:** User A sets `basicSalary: -500000` → `PERMISSION_DENIED`.
8. **Invalid regime enum:** User A sets `recommendedRegime: "hybrid"` → `PERMISSION_DENIED`.
9. **Spoofed client timestamp:** User A creates a tax plan with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` → `PERMISSION_DENIED`.
10. **Immutable ownerId mutation:** User A updates `/users/userA/taxPlans/p1` changing `ownerId` to `"userB"` → `PERMISSION_DENIED`.
11. **Malformed financialYear string:** User A creates a plan with `financialYear: "2025"` instead of `"FY 2025-26"` → `PERMISSION_DENIED`.
12. **Blanket collection list:** User B attempts to list `/users/userA/taxPlans` → `PERMISSION_DENIED`.
