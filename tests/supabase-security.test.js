import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const supabaseSource = await readFile(new URL("../src/lib/supabase.ts", import.meta.url), "utf8");
const dashboardSource = await readFile(new URL("../src/AdminDashboard.tsx", import.meta.url), "utf8");
const accountsSource = await readFile(new URL("../src/AdminAccountsPanel.tsx", import.meta.url), "utf8");
const appSource = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");
const adminPortalSelectionSource = await readFile(new URL("../src/AdminPortalSelection.tsx", import.meta.url), "utf8");
const memberLoginSource = await readFile(new URL("../src/MemberLogin.tsx", import.meta.url), "utf8");

test("browser Supabase client uses publishable configuration, not a service-role secret", () => {
  assert.match(supabaseSource, /VITE_SUPABASE_PUBLISHABLE_KEY/);
  assert.doesNotMatch(supabaseSource, /service_role|SUPABASE_SERVICE_ROLE_KEY|secret_key/i);
});

test("administrator access is gated by database-confirmed roles", () => {
  assert.match(dashboardSource, /user_roles/);
  assert.match(dashboardSource, /claim_initial_super_admin/);
  assert.match(dashboardSource, /account_status/);
  assert.match(dashboardSource, /SUPER_ADMIN_EMAIL/);
});

test("Super Admin and Association Admin have separate role-bound login portals", () => {
  assert.match(appSource, /requestedPortal === "super-admin"/);
  assert.match(appSource, /PublicHome/);
  assert.match(appSource, /AdminDashboard accessMode=\{adminMode\}/);
  assert.match(dashboardSource, /account\.roles\.includes\("super_admin"\)/);
  assert.match(dashboardSource, /account\.roles\.includes\("platform_admin"\)/);
  assert.match(dashboardSource, /account\.roles\.includes\("association_admin"\)/);
  assert.match(dashboardSource, /portalMismatch/);
  assert.match(adminPortalSelectionSource, /href="\?portal=super-admin"/);
  assert.match(adminPortalSelectionSource, /href="\?portal=association-admin"/);
  assert.match(adminPortalSelectionSource, /href="\?portal=member"/);
  assert.match(adminPortalSelectionSource, /aasa-portal-member-card/);
  assert.match(adminPortalSelectionSource, /memberTitle: "Member Portal"/);
  assert.match(appSource, /Do not silently restore a remembered Super Admin session/);
  assert.match(appSource, /supabase\.auth\.signOut\(\{ scope: "local" \}\)/);
  assert.match(appSource, /let bootstrapComplete = false/);
  assert.match(appSource, /if \(!bootstrapComplete\) return/);
  assert.match(appSource, /let requiresExplicitSignIn = false/);
  assert.match(appSource, /requiresExplicitSignIn && event !== "SIGNED_IN"/);
  assert.match(appSource, /if \(roleError\)/);
  assert.ok(dashboardSource.includes('const [email, setEmail] = useState("");'));
  assert.match(appSource, /route === "member_login"/);
  assert.match(appSource, /if \(requestedPortal === "member"\)/);
  assert.match(memberLoginSource, /aasa_link_own_member_account/);
  assert.match(memberLoginSource, /from\("aasa_members"\)/);
  assert.match(memberLoginSource, /window\.location\.assign\("\.\/"/);
});

test("administrator account changes use database RPCs rather than direct client table writes", () => {
  assert.match(accountsSource, /rpc\(["']admin_list_accounts["']\)/);
  assert.match(accountsSource, /rpc\(["']admin_manage_account["']/);
  assert.doesNotMatch(accountsSource, /\.from\(["']user_roles["']\)\.(insert|update|delete)/);
});

test("permanent Super Admin and current account are protected in the UI", () => {
  assert.match(accountsSource, /protectedUser\s*\|\|\s*self/);
  assert.match(accountsSource, /SUPER_ADMIN_EMAIL/);
});

const electionsSource = await readFile(new URL("../src/ElectionsModule.tsx", import.meta.url), "utf8");
const electionResultsMigration = await readFile(new URL("../supabase/migrations/20261029163000_protect_anonymous_ballot_rows.sql", import.meta.url), "utf8");
const ballotPrivilegesMigration = await readFile(new URL("../supabase/migrations/20261029164000_revoke_direct_ballot_table_access.sql", import.meta.url), "utf8");
const ballotFunctionMigration = await readFile(new URL("../supabase/migrations/20261029165000_harden_secret_ballot_function_search_path.sql", import.meta.url), "utf8");
const electionResultsGrantMigration = await readFile(new URL("../supabase/migrations/20261029166000_restrict_closed_election_results_rpc.sql", import.meta.url), "utf8");

test("election results use aggregate RPC and do not expose individual ballot rows to the browser", () => {
  assert.match(electionsSource, /rpc\(["']aasa_get_closed_election_results["']\)/);
  assert.doesNotMatch(electionsSource, /from\(["']aasa_secret_ballots["']\)/);
  assert.match(electionResultsMigration, /drop policy if exists aasa_secret_ballots_read_permission/i);
  assert.match(electionResultsMigration, /revoke select on table public\.aasa_secret_ballots from anon, authenticated/i);
  assert.match(ballotPrivilegesMigration, /revoke all privileges on table public\.aasa_secret_ballots from anon, authenticated/i);
  assert.ok(ballotFunctionMigration.includes("set search_path = ''"));
  assert.ok(ballotFunctionMigration.includes("auth.uid()"));
  assert.match(electionResultsGrantMigration, /revoke all on function public\.aasa_get_closed_election_results\(\) from public, anon/i);
  assert.match(electionResultsGrantMigration, /grant execute on function public\.aasa_get_closed_election_results\(\) to authenticated/i);
});


const projectsSource = await readFile(new URL("../src/ProjectsModule.tsx", import.meta.url), "utf8");
const projectDashboardSource = await readFile(new URL("../src/AdminDashboard.tsx", import.meta.url), "utf8");
const projectMigration = await readFile(new URL("../supabase/migrations/20261030170000_projects_management_core.sql", import.meta.url), "utf8");
const projectGrantMigration = await readFile(new URL("../supabase/migrations/20261030173000_harden_projects_table_grants.sql", import.meta.url), "utf8");
const projectWorkflowMigration = await readFile(new URL("../supabase/migrations/20261030180000_project_workflow_integrity.sql", import.meta.url), "utf8");
const projectPrivacyMigration = await readFile(new URL("../supabase/migrations/20261030183000_restrict_project_budget_visibility.sql", import.meta.url), "utf8");
const projectBudgetLockMigration = await readFile(new URL("../supabase/migrations/20261030184000_lock_approved_project_budget.sql", import.meta.url), "utf8");

test("Projects workspace is connected to the administrator dashboard with database permission gates", () => {
  assert.match(projectDashboardSource, /ProjectsModule/);
  assert.match(projectDashboardSource, /projects\.manage/);
  assert.match(projectDashboardSource, /projects\.approve/);
  assert.match(projectsSource, /from\(["']aasa_projects["']\)/);
  assert.match(projectsSource, /aasa_list_project_assignable_members/);
  assert.match(projectsSource, /aasa_list_project_committees/);
});

test("Projects workspace covers proposals, teams, milestones, tasks, progress, risks and documents", () => {
  for (const table of ["aasa_project_members","aasa_project_milestones","aasa_project_tasks","aasa_project_progress_reports","aasa_project_risks","aasa_project_documents"]) {
    assert.ok(projectsSource.includes(table), "project workflow table is present");
  }
  assert.match(projectsSource, /aasa_review_project_budget/);
  assert.match(projectsSource, /aasa_request_project_completion/);
  assert.match(projectsSource, /aasa_review_project_completion/);
  assert.match(projectsSource, /Ayyuka da Ci gaban Ƙungiya/);
  assert.match(projectsSource, /المشاريع والتطوير/);
  assert.doesNotMatch(projectsSource, /insert\(\s*\{\s*title:\s*["']Demo/i);
});

test("project tables have RLS, permission policies and audited lifecycle RPCs", () => {
  assert.match(projectMigration, /enable row level security/i);
  assert.doesNotMatch(projectMigration, /revoke all on all tables in schema public/i);
  assert.match(projectMigration, /create policy aasa_projects_read_authorised/i);
  assert.match(projectMigration, /projects\.approve/);
  assert.match(projectMigration, /aasa_update_own_project_task/);
  assert.match(projectMigration, /aasa_review_project_budget/);
  assert.match(projectMigration, /aasa_review_project_completion/);
  assert.match(projectGrantMigration, /revoke all on table public\.%I from anon, authenticated, public/i);
  assert.match(projectGrantMigration, /revoke all on function public\.aasa_guard_project_approval_fields\(\) from public, anon, authenticated/i);
  assert.match(projectWorkflowMigration, /length\(btrim\(coalesce\(new\.completion_report,''\)\)\)<50/i);
  assert.match(projectWorkflowMigration, /This project status transition is not permitted/i);
  assert.match(projectBudgetLockMigration, /approved project budget is locked/i);
  assert.match(projectBudgetLockMigration, /final report awaiting review cannot be edited/i);
});


const memberDashboardSource = await readFile(new URL("../src/MemberDashboard.tsx", import.meta.url), "utf8");
const memberTasksSource = await readFile(new URL("../src/MyProjectTasks.tsx", import.meta.url), "utf8");

test("assigned project members can see and update only their own assigned tasks through a permission-checked RPC", () => {
  assert.match(memberDashboardSource, /MyProjectTasks/);
  assert.match(memberTasksSource, /aasa_list_my_project_tasks/);
  assert.match(memberTasksSource, /rpc\(["']aasa_update_own_project_task["']/);
  assert.match(projectMigration, /t\.assigned_to_member_id=v_member_id/i);
  assert.match(projectMigration, /aasa_is_project_member/);
  assert.match(projectPrivacyMigration, /aasa_list_my_project_tasks/);
  assert.match(projectPrivacyMigration, /projects\.approve/);
  assert.match(projectPrivacyMigration, /p\.status not in/);
});

const idCenterSource = await readFile(new URL("../src/IDCenterModule.tsx", import.meta.url), "utf8");
test("AASA ID Center is a dedicated dashboard section adjacent to Membership", () => {
  assert.ok(dashboardSource.includes("IDCenterModule"));
  assert.ok(dashboardSource.includes('"id_center"'));
  assert.ok(dashboardSource.includes('"cards.issue"'));
  assert.ok(dashboardSource.includes('"cards.revoke"'));
});
test("ID Center uses approved member-card RPCs and QR verification rather than direct card writes", () => {
  assert.ok(idCenterSource.includes("aasa_issue_member_card"));
  assert.ok(idCenterSource.includes('rpc("aasa_list_id_center_members")'));
  assert.ok(!idCenterSource.includes('.from("aasa_members")'));
  assert.ok(idCenterSource.includes("aasa_revoke_member_card"));
  assert.ok(idCenterSource.includes("QRCode.toDataURL"));
  assert.ok(idCenterSource.includes("window.print()"));
  assert.ok(!idCenterSource.includes('.from("aasa_member_cards").insert'));
  assert.ok(!idCenterSource.includes('.from("aasa_member_cards").update'));
  assert.ok(!idCenterSource.includes('.from("aasa_member_cards").delete'));
});

const publicVerificationSource = await readFile(new URL("../src/VerifyMemberCard.tsx", import.meta.url), "utf8");
const verificationFunctionSource = await readFile(new URL("../supabase/functions/aasa-public-card-verification/index.ts", import.meta.url), "utf8");
test("public QR verification exposes only safe membership facts and never personal contact or location data", () => {
  assert.match(publicVerificationSource, /aasa-public-card-verification/);
  assert.match(publicVerificationSource, /aasa-logo\.svg/);
  assert.doesNotMatch(publicVerificationSource, /aasa-school-logo\.jpg/);
  assert.match(publicVerificationSource, /Membership successfully verified/);
  assert.match(publicVerificationSource, /Privacy by design/);
  assert.doesNotMatch(publicVerificationSource, /m\.phone|m\.address|m\.photo_url|m\.date_of_birth/);
  assert.match(verificationFunctionSource, /\.select\("member_number,full_name,membership_type,status"\)/);
  assert.match(verificationFunctionSource, /member_number: member\.member_number/);
  assert.match(verificationFunctionSource, /membership_type: member\.membership_type/);
  assert.match(verificationFunctionSource, /member\.status !== "active"/);
  assert.match(verificationFunctionSource, /Cache-Control/);
  assert.doesNotMatch(verificationFunctionSource, /createSignedUrl|\bm\.(phone|address|photo_path|date_of_birth|emergency_contact_phone|nationality|local_government_area)/);
});;;;

const publicRegistrationSource = await readFile(new URL("../src/PublicMemberRegistration.tsx", import.meta.url), "utf8");
const registrationFunctionSource = await readFile(new URL("../supabase/functions/aasa-public-member-registration/index.ts", import.meta.url), "utf8");
const registrationPhotoMigration = await readFile(new URL("../supabase/migrations/20261031220000_require_member_registration_photo.sql", import.meta.url), "utf8");
const memberPhotoStorageMigration = await readFile(new URL("../supabase/migrations/20261104094951_isolate_aasa_member_photo_storage.sql", import.meta.url), "utf8");
const completeRegistrationMigration = await readFile(new URL("../supabase/migrations/20261103190000_complete_public_member_application.sql", import.meta.url), "utf8");
test("public membership registration requires a validated passport photograph and submits through the secure upload function", () => {
  assert.match(publicRegistrationSource, /type="file"/);
  assert.match(publicRegistrationSource, /required=\{!photoFile\}/);
  assert.match(publicRegistrationSource, /photoFile\.size>5\*1024\*1024/);
  assert.match(publicRegistrationSource, /aasa-public-member-registration/);
  assert.match(registrationFunctionSource, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(registrationFunctionSource, /req\.headers\.get\("apikey"\)/);
  assert.match(registrationFunctionSource, /SUPABASE_PUBLISHABLE_KEY/);
  assert.match(registrationFunctionSource, /createClient/);
  assert.match(registrationFunctionSource, /aasa_submit_member_application/);
  assert.match(registrationFunctionSource, /applications\//);
  assert.match(registrationFunctionSource, /aasa-member-photos/);
  assert.match(registrationFunctionSource, /5 \* 1024 \* 1024/);
  assert.match(registrationPhotoMigration, /photo_path/);
  assert.match(registrationPhotoMigration, /revoke all on function public\.aasa_submit_member_application\(jsonb\) from public, anon, authenticated/i);
  assert.match(registrationPhotoMigration, /grant execute on function public\.aasa_submit_member_application\(jsonb\) to service_role/i);
  assert.match(publicRegistrationSource, /Occupation.{1,3}Current status/);
  assert.match(publicRegistrationSource, /emergency_contact_name/);
  assert.match(publicRegistrationSource, /Complete all three emergency contact fields/);
  assert.match(publicRegistrationSource, /My photograph, phone number, email, address, date of birth and emergency contact details remain private/);
  assert.match(completeRegistrationMigration, /occupation,emergency_contact_name,emergency_contact_relationship,emergency_contact_phone/);
  assert.match(completeRegistrationMigration, /Complete all emergency contact fields/);
});
test("membership identity card and QR verification explicitly label the unique member number as ID Number", () => {
  assert.match(idCenterSource, /memberNo:"ID number"/);
  assert.match(idCenterSource, /aasa-card-id-label/);
  assert.match(publicVerificationSource, /Member number/);
});

const anonOperationalTablesMigration = await readFile(new URL("../supabase/migrations/20261101083346_revoke_anon_access_from_private_aasa_operational_tables.sql", import.meta.url), "utf8");
test("private operational AASA tables explicitly revoke anonymous table privileges", () => {
  for (const table of ["aasa_complaints","aasa_financial_approvals","aasa_notifications","aasa_system_settings","aasa_tasks","aasa_voter_eligibility"]) {
    assert.ok(anonOperationalTablesMigration.includes("public." + table), "private table is covered");
  }
  assert.match(anonOperationalTablesMigration, /revoke all privileges[\s\S]*from anon/i);
});


const welfareSource = await readFile(new URL("../src/WelfareModule.tsx", import.meta.url), "utf8");
const sensitiveWelfareMigration = await readFile(new URL("../supabase/migrations/20261101111855_restrict_high_sensitivity_welfare_case_access.sql", import.meta.url), "utf8");
test("highly restricted welfare cases have separate read and management permissions and remain assigned-handler scoped", () => {
  assert.match(welfareSource, /highly_restricted/);
  assert.match(sensitiveWelfareMigration, /welfare\.cases\.sensitive\.read/);
  assert.match(sensitiveWelfareMigration, /welfare\.cases\.sensitive\.manage/);
  assert.match(sensitiveWelfareMigration, /confidentiality = 'highly_restricted'[\s\S]*assigned_to = \(select auth\.uid\(\)\)/);
  assert.match(sensitiveWelfareMigration, /with check[\s\S]*confidentiality = 'highly_restricted'/i);
});


const electionEligibilityMigration = await readFile(new URL("../supabase/migrations/20261101112025_enforce_election_voter_eligibility_snapshots.sql", import.meta.url), "utf8");
test("election opening snapshots eligible active members and voting RPCs enforce the snapshot", () => {
  assert.match(electionEligibilityMigration, /aasa_snapshot_voter_eligibility_on_voting_open/);
  assert.match(electionEligibilityMigration, /on conflict \(election_id, member_id\) do nothing/i);
  assert.match(electionEligibilityMigration, /membership_status/);
  assert.match(electionEligibilityMigration, /aasa_voter_eligibility ve[\s\S]*ve\.eligible = true/i);
  assert.match(electionEligibilityMigration, /This member is not eligible to vote in this election/);
  assert.match(electionEligibilityMigration, /set search_path = ''/i);
});


const communicationsMigration = await readFile(new URL("../supabase/migrations/20261101142000_aasa_announcements_and_in_app_notification_delivery.sql", import.meta.url), "utf8");
const announcementAudienceMigration = await readFile(new URL("../supabase/migrations/20261101143000_add_secure_announcement_committee_audience_lookup.sql", import.meta.url), "utf8");
const announcementTestExclusionMigration = await readFile(new URL("../supabase/migrations/20261101143500_exclude_test_members_from_announcement_delivery.sql", import.meta.url), "utf8");
const communicationsSource = await readFile(new URL("../src/CommunicationsModule.tsx", import.meta.url), "utf8");
const notificationsInboxSource = await readFile(new URL("../src/NotificationsInbox.tsx", import.meta.url), "utf8");
test("official announcements use permission-checked atomic in-app delivery and exclude test members", () => {
  assert.match(communicationsMigration, /aasa_publish_announcement/);
  assert.match(communicationsMigration, /aasa_has_permission\('announcements\.publish'\)/);
  assert.match(communicationsMigration, /aasa_notifications/);
  assert.match(communicationsMigration, /aasa_mark_notification_read/);
  assert.match(communicationsMigration, /recipient_user_id = auth\.uid\(\)/);
  assert.match(announcementAudienceMigration, /aasa_list_announcement_committees/);
  assert.match(announcementTestExclusionMigration, /coalesce\(m\.is_test_record,false\) = false/);
  assert.match(communicationsSource, /all_members/);
  assert.match(communicationsSource, /executives/);
  assert.match(communicationsSource, /committee/);
  assert.match(notificationsInboxSource, /aasa_mark_notification_read/);
  assert.match(notificationsInboxSource, /from\("aasa_notifications"\)/);
});


const notificationConstraintFix = await readFile(new URL("../supabase/migrations/20261101184500_align_notification_delivery_with_status_constraints.sql", import.meta.url), "utf8");
test("in-app notification channel and read state respect the existing delivery status constraints", () => {
  assert.match(notificationConstraintFix, /select user_id,'IN_APP'/);
  assert.match(notificationConstraintFix, /'DELIVERED'/);
  assert.match(notificationConstraintFix, /set read_at = coalesce\(read_at,now\(\)\)/);
  assert.doesNotMatch(notificationConstraintFix, /delivery_status\s*=\s*'READ'/);
  assert.match(notificationConstraintFix, /aasa_announcements\.publish/);
});

const membershipSource = await readFile(new URL("../src/MembershipModule.tsx", import.meta.url), "utf8");
test("Membership owns member records only; identity-card lifecycle is confined to ID Centre", () => {
  assert.match(membershipSource, /from\(["']aasa_members["']\)/);
  assert.doesNotMatch(membershipSource, /aasa_member_cards|aasa_issue_member_card|aasa_revoke_member_card|issueCard|revokeCard|cardPreview|QRCode/);
  assert.match(idCenterSource, /aasa_issue_member_card/);
  assert.match(idCenterSource, /aasa_revoke_member_card/);
});


test("member photographs use a dedicated private bucket with Membership-scoped access", () => {
  assert.match(membershipSource, /aasa-member-photos/);
  assert.doesNotMatch(membershipSource, /aasa-documents/);
  assert.match(membershipSource, /members\//);
  assert.match(idCenterSource, /memberPhotoBucket/);
  assert.match(memberPhotoStorageMigration, /aasa-member-photos/);
  assert.match(memberPhotoStorageMigration, /membership\.read/);
  assert.match(memberPhotoStorageMigration, /membership\.create/);
  assert.match(memberPhotoStorageMigration, /membership\.update/);
  assert.match(memberPhotoStorageMigration, /aasa_legacy_member_photos_read/);
});


const modulePermissionOwnershipMigration = await readFile(new URL("../supabase/migrations/20261104095400_align_permissions_with_module_ownership.sql", import.meta.url), "utf8");
test("permission groups follow the owning AASA workspace without changing permission keys", () => {
  assert.match(modulePermissionOwnershipMigration, /'cards\.issue','cards\.revoke'\) then 'id_center'/);
  assert.match(modulePermissionOwnershipMigration, /'committees\.manage','executives\.manage'\) then 'governance'/);
  assert.match(modulePermissionOwnershipMigration, /'complaints\.manage','complaints\.review','complaints\.submit'\) then 'complaints'/);
  assert.match(modulePermissionOwnershipMigration, /'projects\.approve','projects\.manage','tasks\.manage'\) then 'projects'/);
  assert.match(modulePermissionOwnershipMigration, /'documents\.manage','reports\.export','reports\.read'\) then 'documents'/);
  assert.match(modulePermissionOwnershipMigration, /'system\.audit\.read'/);
});


const governanceModuleSource = await readFile(new URL("../src/GovernanceModule.tsx", import.meta.url), "utf8");
const electionsModuleSource = await readFile(new URL("../src/ElectionsModule.tsx", import.meta.url), "utf8");
const meetingsModuleSource = await readFile(new URL("../src/MeetingsModule.tsx", import.meta.url), "utf8");
const financeModuleSource = await readFile(new URL("../src/FinanceModule.tsx", import.meta.url), "utf8");
const welfareModuleSource = await readFile(new URL("../src/WelfareModule.tsx", import.meta.url), "utf8");
const complaintsModuleSource = await readFile(new URL("../src/ComplaintsModule.tsx", import.meta.url), "utf8");
const documentsModuleSource = await readFile(new URL("../src/DocumentsModule.tsx", import.meta.url), "utf8");
const projectsModuleSource = await readFile(new URL("../src/ProjectsModule.tsx", import.meta.url), "utf8");

test("module workspaces cannot directly mutate another module's owned records", () => {
  const mutation = (table) => new RegExp(String.raw`\.from\(["']${table}["']\)\.(insert|update|upsert|delete)\s*\(`);
  assert.doesNotMatch(idCenterSource, mutation("aasa_members"));
  assert.doesNotMatch(membershipSource, /aasa_member_cards/);
  assert.doesNotMatch(documentsModuleSource, mutation("aasa_project_documents"));
  assert.doesNotMatch(projectsModuleSource, mutation("aasa_documents"));
  assert.doesNotMatch(governanceModuleSource, mutation("aasa_members"));
  assert.doesNotMatch(governanceModuleSource, mutation("aasa_elections"));
  assert.doesNotMatch(electionsModuleSource, mutation("aasa_leadership_appointments"));
  assert.doesNotMatch(electionsModuleSource, mutation("aasa_positions"));
  assert.doesNotMatch(meetingsModuleSource, mutation("aasa_members"));
  assert.doesNotMatch(financeModuleSource, mutation("aasa_members"));
  assert.doesNotMatch(financeModuleSource, mutation("aasa_welfare_cases"));
  assert.doesNotMatch(welfareModuleSource, mutation("aasa_complaints"));
  assert.doesNotMatch(welfareModuleSource, mutation("aasa_finance_entries"));
  assert.doesNotMatch(complaintsModuleSource, mutation("aasa_welfare_cases"));
});



test("Finance workspace gates read, create, approval, reconciliation and audit export independently", () => {
  assert.ok(dashboardSource.includes('FinanceModule userId={account.id} canRead='));
  assert.ok(dashboardSource.includes('canCreate={role === "super_admin" || account.permissions.includes("finance.records.create")}'));
  assert.ok(dashboardSource.includes('canApprove={role === "super_admin" || account.permissions.includes("finance.transactions.approve")}'));
  assert.ok(dashboardSource.includes('canReconcile={role === "super_admin" || account.permissions.includes("finance.reconcile")}'));
  assert.ok(dashboardSource.includes('canAudit={role === "super_admin" || account.permissions.includes("finance.audit.read")}'));
  assert.ok(financeModuleSource.includes('{canCreate&&<section'));
  assert.ok(financeModuleSource.includes('{canRead&&<section'));
  assert.ok(financeModuleSource.includes('&&canApprove?'));
  assert.ok(financeModuleSource.includes('&&canReconcile?'));
  assert.ok(financeModuleSource.includes('{canAudit&&<button'));
  assert.ok(financeModuleSource.includes('if(!canApprove)'));
  assert.ok(financeModuleSource.includes('if(!canReconcile)'));
});

test("admin workspace navigation recognises each module's own granular permission keys", () => {
  const accessMapStart = dashboardSource.indexOf("const canAccessSection");
  const accessMapEnd = dashboardSource.indexOf("const visibleSections", accessMapStart);
  const accessMap = dashboardSource.slice(accessMapStart, accessMapEnd);
  for (const permission of [
    "committees.assigned.read","announcements.read","notifications.send","complaints.submit",
    "events.manage","attendance.record","tasks.manage","finance.audit.read","finance.reconcile",
    "welfare.cases.sensitive.read","welfare.cases.sensitive.manage","reports.read","reports.export",
    "system.audit.read","platform.health.read","system.settings.manage"
  ]) assert.ok(accessMap.includes(permission), "workspace access map includes " + permission);
});


const idCenterReadMigration = await readFile(new URL("../supabase/migrations/20261104100300_separate_id_center_read_access.sql", import.meta.url), "utf8");
test("ID Centre card access has its own read permission and uses a scoped member lookup RPC", () => {
  assert.match(idCenterReadMigration, /cards\.read/);
  assert.match(idCenterReadMigration, /aasa_list_id_center_members/);
  assert.match(idCenterReadMigration, /set search_path = ''/);
  assert.match(idCenterReadMigration, /revoke all on function public\.aasa_list_id_center_members\(\) from public, anon, authenticated/i);
  assert.match(idCenterReadMigration, /grant execute on function public\.aasa_list_id_center_members\(\) to authenticated/i);
  assert.match(dashboardSource, /id_center: \["cards\.read","cards\.issue","cards\.revoke"\]/);
});


const idCenterMinimalFieldsMigration = await readFile(new URL("../supabase/migrations/20261104100700_reduce_id_center_member_lookup_fields.sql", import.meta.url), "utf8");
test("ID Centre receives only member fields displayed or required on the identity card", () => {
  for (const field of ["member_number","full_name","email","phone","membership_type","status","address","photo_path","nationality","country_of_residence","state_of_residence","local_government_area","ward","occupation"]) {
    assert.ok(idCenterMinimalFieldsMigration.includes("m." + field), "ID Centre lookup includes " + field);
  }
  for (const field of ["date_of_birth","gender","joined_on","city_of_residence","emergency_contact_phone","notes"]) {
    assert.ok(!idCenterMinimalFieldsMigration.includes("m." + field), "ID Centre lookup excludes " + field);
  }
});


const meetingPermissionMigration = await readFile(new URL("../supabase/migrations/20261104101200_refine_meeting_event_attendance_permissions.sql", import.meta.url), "utf8");
const meetingsModuleSourceForPermissionChecks = await readFile(new URL("../src/MeetingsModule.tsx", import.meta.url), "utf8");
test("Meetings, Events and Attendance use their own permissions and controls", () => {
  assert.match(meetingPermissionMigration, /aasa_has_permission\('events\.manage'\)/);
  assert.match(meetingPermissionMigration, /aasa_has_permission\('attendance\.record'\)/);
  assert.match(meetingPermissionMigration, /aasa_has_permission\('meetings\.manage'\)/);
  assert.match(meetingsModuleSourceForPermissionChecks, /canManageMeetings/);
  assert.match(meetingsModuleSourceForPermissionChecks, /canManageEvents/);
  assert.match(meetingsModuleSourceForPermissionChecks, /canRecordAttendance/);
  assert.match(meetingsModuleSourceForPermissionChecks, /rpc\("aasa_list_members_for_meeting_attendance"\)/);
  assert.ok(dashboardSource.includes('meetings: ["meetings.manage","attendance.record","events.manage"]'));
  assert.doesNotMatch(dashboardSource, /meetings: \["meetings\.manage","meetings\.self\.read"/);
});


const alumniModuleSource = await readFile(new URL("../src/AlumniModule.tsx", import.meta.url), "utf8");
test("Alumni Management uses its own table, permission gates and verified Membership references", () => {
  assert.match(dashboardSource, /import AlumniModule from "\.\/AlumniModule"/);
  assert.match(dashboardSource, /alumni: \["alumni\.read","alumni\.manage"\]/);
  assert.match(dashboardSource, /section === "alumni"/);
  assert.match(alumniModuleSource, /from\("aasa_alumni_records"\)/);
  assert.match(alumniModuleSource, /member_id/);
  assert.match(alumniModuleSource, /canManage/);
  assert.match(alumniModuleSource, /canLookupMembers/);
  assert.match(alumniModuleSource, /exportCsv/);
  assert.doesNotMatch(alumniModuleSource, /\.from\(["']aasa_members["']\)\.(insert|update|upsert|delete)\s*\(/);
});


const alumniPermissionIntegrityMigration = await readFile(new URL("../supabase/migrations/20261118220000_complete_alumni_permissions_and_integrity.sql", import.meta.url), "utf8");
test("Alumni permissions are granted only to association administrators and protected by database integrity", () => {
  assert.match(alumniPermissionIntegrityMigration, /'alumni\.read', 'alumni\.manage'/);
  assert.match(alumniPermissionIntegrityMigration, /where r\.role_key = 'association_admin'/);
  assert.match(alumniPermissionIntegrityMigration, /on conflict \(role_id, permission_id\) do nothing/i);
  assert.match(alumniPermissionIntegrityMigration, /create unique index if not exists aasa_alumni_records_member_id_unique/i);
  assert.ok(alumniPermissionIntegrityMigration.includes("before insert or update on public.aasa_alumni_records"));
  assert.ok(alumniPermissionIntegrityMigration.includes("new.updated_at := now()"));
  assert.ok(alumniPermissionIntegrityMigration.includes("new.created_by := old.created_by"));
  assert.ok(alumniPermissionIntegrityMigration.includes("new.updated_by := auth.uid()"));
  assert.ok(alumniPermissionIntegrityMigration.includes("if auth.uid() is not null then"));
  assert.match(alumniModuleSource, /updated_by: userId/);
  assert.match(alumniModuleSource, /created_by: userId/);
  assert.doesNotMatch(alumniModuleSource, /\.from\(["']aasa_members["']\)\.(insert|update|upsert|delete)\s*\(/);
});

const alumniOperationsSource = await readFile(new URL("../src/AlumniOperationsModule.tsx", import.meta.url), "utf8");
const alumniOperationsMigration = await readFile(new URL("../supabase/migrations/20261119110000_alumni_management_centre_operations.sql", import.meta.url), "utf8");

test("Alumni operations remain separate from AASA financial ledgers", () => {
  assert.match(alumniOperationsSource, /non-financial/i);
  assert.doesNotMatch(alumniOperationsSource, /aasa_finance_entries|aasa_payments|aasa_receipts/);
  assert.doesNotMatch(alumniOperationsMigration, /amount_minor|currency_code|payment_reference/);
});

test("Alumni operational records enforce RLS, verified-alumni linkage and privacy-conscious audit", () => {
  assert.match(alumniOperationsMigration, /enable row level security/i);
  assert.match(alumniOperationsMigration, /aasa_require_verified_alumni/);
  assert.match(alumniOperationsMigration, /aasa_alumni_activity_log/);
  assert.match(alumniOperationsMigration, /revoke insert,update,delete on public\.aasa_alumni_activity_log from authenticated/i);
  assert.match(alumniOperationsSource, /aasa_alumni_education_history/);
  assert.match(alumniOperationsSource, /aasa_alumni_event_registrations/);
  assert.match(alumniOperationsSource, /aasa_alumni_chapter_members/);
  assert.match(alumniOperationsSource, /aasa_alumni_mentorships/);
  assert.match(alumniOperationsSource, /aasa_alumni_engagement_activities/);
});

const alumniCommunicationsMigration = await readFile(new URL("../supabase/migrations/20261119120000_alumni_targeted_communications.sql", import.meta.url), "utf8");

test("Alumni communications target verified active members and use governed in-app delivery", () => {
  assert.match(alumniCommunicationsMigration, /graduation_verification_status='verified'/);
  assert.match(alumniCommunicationsMigration, /m\.status='active'/);
  assert.match(alumniCommunicationsMigration, /coalesce\(m\.is_test_record,false\)=false/);
  assert.match(alumniCommunicationsMigration, /'IN_APP'/);
  assert.match(alumniCommunicationsMigration, /aasa_archive_alumni_announcement/);
  assert.match(alumniCommunicationsMigration, /aasa_invite_alumni_to_event/);
  assert.match(alumniCommunicationsMigration, /security definer/i);
  assert.match(alumniOperationsSource, /aasa_alumni_mentorship_sessions/);
});

const alumniCareerMigration = await readFile(new URL("../supabase/migrations/20261119130000_alumni_career_opportunities.sql", import.meta.url), "utf8");

test("Alumni career opportunities are RLS protected and restricted to verified alumni", () => {
  assert.match(alumniCareerMigration, /enable row level security/i);
  assert.match(alumniCareerMigration, /aasa_require_verified_alumni/);
  assert.match(alumniCareerMigration, /aasa_validate_alumni_opportunity_application/);
  assert.match(alumniCareerMigration, /closing date/i);
  assert.match(alumniOperationsSource, /aasa_alumni_career_opportunities/);
  assert.match(alumniOperationsSource, /aasa_alumni_opportunity_applications/);
});


test("administrator portal permissions are isolated to the selected database role", () => {
  assert.match(dashboardSource, /const portalRoleRows = activeRoleRows\.filter/);
  assert.match(dashboardSource, /roleKey === "association_admin"/);
  assert.match(dashboardSource, /roleKey === "super_admin" \|\| roleKey === "platform_admin"/);
  assert.match(dashboardSource, /accessMode === "super_admin" && \(account\.roles\.includes\("super_admin"\) \|\| account\.roles\.includes\("platform_admin"\)\)/);
  assert.match(dashboardSource, /accessMode === "super_admin" && account\.email\.toLowerCase\(\) === SUPER_ADMIN_EMAIL/);
});


const supabaseClientSource = await readFile(new URL("../src/lib/supabase.ts", import.meta.url), "utf8");
const packageManifest = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));

test("administrator login supports OTP and Supabase WebAuthn passkeys without bypassing role checks", () => {
  assert.match(packageManifest.dependencies["@supabase/supabase-js"], /\^2\.105\.0/);
  assert.match(supabaseClientSource, /experimental:\s*\{\s*passkey:\s*true\s*\}/);
  assert.match(dashboardSource, /signInWithOtp\(/);
  assert.match(dashboardSource, /verifyOtp\(/);
  assert.match(dashboardSource, /signInWithPasskey\(\)/);
  assert.match(dashboardSource, /registerPasskey\(\)/);
  assert.match(dashboardSource, /supabase\.auth\.passkey\.list\(\)/);
  assert.match(dashboardSource, /supabase\.auth\.passkey\.delete\(\{ passkeyId \}\)/);
  assert.match(dashboardSource, /hasPortalRole && <section className="aasa-panel aasa-passkey-panel"/);
  assert.match(dashboardSource, /window\.isSecureContext/);
  assert.match(dashboardSource, /PublicKeyCredential/);
});


const presidentDashboardSource = await readFile(new URL("../src/PresidentDashboard.tsx", import.meta.url), "utf8");
test("President Executive Office requires an active, approved, non-test President appointment linked to the signed-in member", () => {
  assert.match(presidentDashboardSource, /eq\("approval_status","APPROVED"\)/);
  assert.match(presidentDashboardSource, /eq\("is_test_record",false\)/);
  assert.match(presidentDashboardSource, /hasVerifiedPresidentAppointment/);
  assert.match(presidentDashboardSource, /x\.member_id===m\.id/);
  assert.match(presidentDashboardSource, /y\.title\.trim\(\)\.toLowerCase\(\)==="president"/);
  assert.match(presidentDashboardSource, /y\.status==="filled"/);
});

test("President dashboard lists only scheduled future meetings and does not mutate governance records", () => {
  assert.match(presidentDashboardSource, /from\("aasa_meetings"\)[\s\S]*?eq\("status","scheduled"\)[\s\S]*?gte\("starts_at"/);
  assert.doesNotMatch(presidentDashboardSource, /from\(["']aasa_(meetings|committees)["']\)\.(insert|update|upsert|delete)\s*\(/);
});
