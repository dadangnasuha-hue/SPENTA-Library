# Security Specification — SPENTA LIBRARY DIGITAL

## 1. Data Invariants
1. Every document ID referenced in single-document reads/writes matches `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
2. Users cannot self-assign privileged roles (`super_admin`, `admin_perpus`, `petugas`, `kepala_perpus`) during registration. Only a verified bootstrapped admin email (`dadangnasuha99@guru.smp.belajar.id` or `dadangnasuha@gmail.com` with `email_verified == true`) or an existing `super_admin` may grant staff roles.
3. PII (`email`, `phone`, `address`, `identityNumber`) inside `/users` and `/members` is strictly restricted to the owning user or authorized staff.
4. Catalog bibliographic collections (`/books`, `/categories`, `/authors`, `/publishers`, `/shelves`) contain no PII and may be read publicly.
5. E-books enforce access level: unauthenticated visitors may only query/read `isPublished == true && accessLevel == 'public'`; authenticated users may read `'public'` and `'member'`; `'restricted'` e-books are strictly staff-only.
6. Favorites, Reservations, Reviews, and Notifications strictly bind writes to `request.auth.uid`.
7. Loans and Returns can only be created or updated by `super_admin`, `admin_perpus`, or `petugas`. Members may only read/list their own loans where `resource.data.memberUserId == request.auth.uid`.
8. Demo records (`isDemo: true`) follow the exact same RBAC and validation rules as production records.
9. Audit logs (`/activityLogs`) are append-only by authenticated staff; no client delete/update allowed.

## 2. Dirty Dozen Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated `create` on `/books/b1` -> DENIED.
2. Self-escalation: new user creating `/users/{uid}` with `role: "super_admin"` (non-bootstrap email) -> DENIED.
3. Email spoofing: token with admin email string but `email_verified: false` attempting `/settings/library` update -> DENIED.
4. Shadow field injection: `create` on `/categories/c1` containing undocumented field `isAdminBypass: true` -> DENIED.
5. PII leak: student (`role: "siswa"`) attempting `get` on another user's `/users/otherUid` or `/members/otherMember` -> DENIED.
6. Cross-user favorite tampering: user A creating `/favorites/f1` with `userId: "userB"` -> DENIED.
7. Invalid ID poisoning: `get` on `/books/` with document ID exceeding 128 chars or containing illegal characters -> DENIED.
8. Restricted e-book leak: student querying `/ebooks` with `accessLevel == "restricted"` -> DENIED.
9. Student loan tampering: student attempting `update` on `/loans/l1` to change `status: "returned"` or `fineAmount: 0` -> DENIED.
10. Value poisoning: admin sending `publishYear: "not-a-number"` or 50KB `title` string to `/books/b1` -> DENIED.
11. Unscoped reservation delete: user A deleting user B's reservation -> DENIED.
12. Activity log forgery / deletion: petugas attempting `delete` on `/activityLogs/log1` -> DENIED.
