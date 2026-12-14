import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('BMSCE Firestore Rules Static Security Checks', () => {
  const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');

  it('starts with global default-deny catch-all and enforces exclusive Website Manager email', () => {
    assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
    assert.match(rulesText, /function isWebsiteManager\(\)[\s\S]*advithashenoy@gmail\.com/);
    assert.match(rulesText, /function isAuthorizedMember\(\)/);
    assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  });

  it('restricts /authorizedAccounts list, create, and delete strictly to Website Manager', () => {
    assert.match(rulesText, /match \/authorizedAccounts\/\{accountKey\}[\s\S]*allow list: if isWebsiteManager\(\);/);
    assert.match(rulesText, /match \/authorizedAccounts\/\{accountKey\}[\s\S]*allow create: if isWebsiteManager\(\)/);
    assert.match(rulesText, /match \/authorizedAccounts\/\{accountKey\}[\s\S]*allow delete: if isWebsiteManager\(\)/);
  });

  it('gates member collections on isAuthorizedMember() and enforces terminal locks', () => {
    assert.match(rulesText, /match \/directory\/\{userId\}[\s\S]*allow list: if isAuthorizedMember\(\) && existing\(\)\.visibility == 'campus';/);
    assert.match(rulesText, /match \/documentRequests\/\{requestId\}[\s\S]*existing\(\)\.currentStage != 'issued'/);
    assert.match(rulesText, /match \/libraryLoans\/\{loanId\}[\s\S]*existing\(\)\.status != 'returned'/);
    assert.match(rulesText, /match \/eventRegistrations\/\{registrationId\}[\s\S]*existing\(\)\.status != 'confirmed'/);
  });

  it('never uses unrestricted allow list: if isSignedIn() or allow delete: if true', () => {
    assert.equal(/allow list:\s*if\s+isSignedIn\(\)\s*;/.test(rulesText), false);
    assert.equal(/allow delete:\s*if\s+true\s*;/.test(rulesText), false);
  });

  it('enforces student issue scoping and zero identity fields on anonymous suggestions', () => {
    assert.match(rulesText, /match \/issues\/\{issueId\}[\s\S]*incoming\(\)\.studentId == request\.auth\.uid/);
    assert.match(rulesText, /function isValidAnonymousSuggestion\(data\)[\s\S]*data\.keys\(\)\.hasOnly\(\[\s*'visibility', 'category', 'departmentScope', 'title', 'message', 'status',\s*'staffResponse', 'respondedBy', 'createdAt', 'updatedAt'\s*\]\)/);
  });

  it('restricts creating and deleting custom branches/departments strictly to Website Manager', () => {
    assert.match(rulesText, /match \/departments\/\{deptId\}[\s\S]*allow create: if isWebsiteManager\(\)/);
    assert.match(rulesText, /match \/departments\/\{deptId\}[\s\S]*allow delete: if isWebsiteManager\(\)/);
  });

  it('enforces Academic Governor scoping for student course selections and guards extraClasses, testLogs, testScores, and adminRecords', () => {
    assert.match(rulesText, /function isPrincipal\(\)/);
    assert.match(rulesText, /function isAcademicGovernor\(\)/);
    assert.match(rulesText, /isAcademicGovernor\(\) &&[\s\S]*existing\(\)\.role == 'student' &&[\s\S]*hasOnly\(\['enrolledCourseIds', 'updatedAt'\]\)/);
    assert.match(rulesText, /match \/extraClasses\/\{sessionId\}[\s\S]*existing\(\)\.status != 'cancelled'/);
    assert.match(rulesText, /match \/testLogs\/\{testId\}[\s\S]*incoming\(\)\.createdById == request\.auth\.uid/);
    assert.match(rulesText, /match \/testScores\/\{scoreId\}[\s\S]*existing\(\)\.studentId == request\.auth\.uid \|\| isStaff\(\)/);
    assert.match(rulesText, /match \/adminRecords\/\{recordId\}[\s\S]*incoming\(\)\.adminUnit == existing\(\)\.adminUnit/);
  });

  it('recognizes librarian role for Central Library staff and secures library catalog and circulation rules', () => {
    assert.match(rulesText, /function isStaff\(\)[\s\S]*'librarian'/);
    assert.match(rulesText, /function isValidAssignableRole\(role\)[\s\S]*'librarian'/);
    assert.match(rulesText, /match \/libraryBooks\/\{bookId\}[\s\S]*allow delete: if isStaff\(\) && isValidId\(bookId\);/);
    assert.match(rulesText, /match \/libraryLoans\/\{loanId\}[\s\S]*incoming\(\)\.studentId == request\.auth\.uid \|\| isStaff\(\)/);
  });
});
