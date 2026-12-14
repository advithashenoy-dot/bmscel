# BMSCE Basavanagudi Campus Portal — Firestore Security Specification

## Exclusive Website Manager & Allowlist Access Model
- **Website Manager (`advithashenoy@gmail.com`)**: Exclusive verified Google account allowed to read, list, create, update, revoke, and delete `/authorizedAccounts/{accountKey}` entries and govern roles & designations across the entire BMSCE portal.
- **Database Allowlist Enforcement (`isAuthorizedMember()`)**: Every non-manager Google account attempting to sign in is checked against `/authorizedAccounts/{normalizedEmailKey(email)}`. Only accounts present in the database with `status == 'active'` are granted portal access and Firestore read/write privileges. Unregistered or `revoked` accounts are denied at both the UI gate and Firestore security rules.
- **Role & Designation Integrity**: Authorized users cannot self-assign or modify their own `role`, `designation`, `department`, `rollOrStaffId`, or `adminUnit`. Their `/users/{uid}` and `/directory/{uid}` documents are strictly validated against their authoritative `/authorizedAccounts/{accountKey}` entry.

## Collection Access Control Matrix
- `/authorizedAccounts/{accountKey}`: Website Manager full CRUD; verified user can `get` only their own normalized email key to verify access, and update only `linkedUid` + `lastLoginAt` when `status == 'active'`.
- `/users/{userId}`: Private PII collection (includes `email`). Owner (when authorized) or Website Manager `get`; Website Manager `list`.
- `/directory/{userId}`: Public-safe BMSCE member roster (`visibility == 'campus'`, zero email/phone PII). Only `isAuthorizedMember()` can read/list.
- `/courses`, `/extraClasses`, `/testLogs`, `/referenceNotes`, `/libraryBooks`, `/placementDrives`, `/suggestions`: Strictly gated by `isAuthorizedMember()` with `visibility == 'campus'` and staff-only creation/scoring gates.
- `/grades`, `/testScores`, `/attendance`, `/eventRegistrations`, `/activityLedger`, `/documentRequests`, `/libraryLoans`, `/issues`, `/adminRecords`: Strictly gated by `isAuthorizedMember()` with student self-scoping (`existing().studentId == request.auth.uid || isStaff()`) and terminal state locking.
- **Academic Governance (`isAcademicGovernor()`)**: Exclusively Academic Admin (`adminUnit == 'Academic'`), HOD (`hod`), Principal (`principal`), and Website Manager may modify a student's `enrolledCourseIds` or delete courses; students cannot edit their own course enrollments.
- **Central Library & Universal Access**: All active `isAuthorizedMember()` users across every role can view, borrow, renew, and return from `/libraryBooks` and `/libraryLoans`. Library Faculty (`librarian`) and staff (`isStaff()`) may curate/edit/delete library catalog entries and issue loans on behalf of members.
- `/events` and `/announcements` and `/departments`: Publicly readable (`existing().visibility == 'campus'`) for the BMSCE public homepage; writes restricted to verified authorized staff / Website Manager.
