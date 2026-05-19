import pytest
from app.models.user import User, UserType, Staff, TriageRole, TriagePermission, StaffType, Researcher
from app.models.report import Vulnerability_Report, ReportStatus
from app.models.program import Program
from app.models.org import Organization
from app.utils.uuid_helpers import generate_uuid_bin, bin_to_uuid

def test_profile_response_staff_payload(client, db):
    # Create a staff user
    staff_user = User(
        user_id=generate_uuid_bin(),
        email="staff@cypher.com",
        username="staff_member",
        password_hash="x",
        full_name="Staff Member",
        user_type=UserType.STAFF,
        is_active=True,
    )
    db.add(staff_user)
    db.commit()
    
    staff = Staff(
        staff_id=generate_uuid_bin(),
        user_id=staff_user.user_id,
        role=TriageRole.MEMBER,
        staff_type=StaffType.TRIAGE,
        permission_level=TriagePermission.WRITE,
        is_active=True,
    )
    db.add(staff)
    db.commit()
    
    client.current_user["value"] = staff_user
    
    response = client.get("/users/me")
    assert response.status_code == 200
    data = response.json()
    assert "staff" in data
    assert data["staff"]["role"] == "MEMBER"
    assert data["staff"]["permission_level"] == "WRITE"


def test_list_ai_verifications_permissions(client, db):
    # Test that staff can list AI verifications, but researchers cannot
    staff_user = User(
        user_id=generate_uuid_bin(),
        email="staff2@cypher.com",
        username="staff_member2",
        password_hash="x",
        full_name="Staff Member 2",
        user_type=UserType.STAFF,
        is_active=True,
    )
    researcher_user = User(
        user_id=generate_uuid_bin(),
        email="res@cypher.com",
        username="researcher",
        password_hash="x",
        full_name="Researcher",
        user_type=UserType.RESEARCHER,
        is_active=True,
    )
    db.add_all([staff_user, researcher_user])
    db.commit()

    # Create staff record
    staff = Staff(
        staff_id=generate_uuid_bin(),
        user_id=staff_user.user_id,
        role=TriageRole.MEMBER,
        staff_type=StaffType.TRIAGE,
        permission_level=TriagePermission.WRITE,
        is_active=True,
    )
    db.add(staff)
    db.commit()

    # Log in as researcher: should be forbidden
    client.current_user["value"] = researcher_user
    response = client.get("/admin/ai-verifications")
    assert response.status_code == 403

    # Log in as staff: should be allowed (empty list is fine)
    client.current_user["value"] = staff_user
    response = client.get("/admin/ai-verifications")
    assert response.status_code == 200
    assert "items" in response.json()


def test_team_members_filtering(client, db):
    # Create an admin, a leader, a member in leader's team, and a member in another team
    admin_user = User(
        user_id=generate_uuid_bin(),
        email="admin@cypher.com",
        username="admin",
        password_hash="x",
        full_name="Admin",
        user_type=UserType.ADMIN,
        is_active=True,
    )
    team1_id = generate_uuid_bin()
    team2_id = generate_uuid_bin()

    leader_user = User(
        user_id=generate_uuid_bin(),
        email="leader@cypher.com",
        username="leader",
        password_hash="x",
        full_name="Leader",
        user_type=UserType.STAFF,
        is_active=True,
    )
    member_user = User(
        user_id=generate_uuid_bin(),
        email="member@cypher.com",
        username="member",
        password_hash="x",
        full_name="Member",
        user_type=UserType.STAFF,
        is_active=True,
    )
    other_member_user = User(
        user_id=generate_uuid_bin(),
        email="other@cypher.com",
        username="other",
        password_hash="x",
        full_name="Other",
        user_type=UserType.STAFF,
        is_active=True,
    )
    db.add_all([admin_user, leader_user, member_user, other_member_user])
    db.commit()

    leader_staff = Staff(
        staff_id=generate_uuid_bin(),
        user_id=leader_user.user_id,
        role=TriageRole.LEADER,
        staff_type=StaffType.TRIAGE,
        team_id=team1_id,
        permission_level=TriagePermission.FULL_CONTROL,
        is_active=True,
    )
    member_staff = Staff(
        staff_id=generate_uuid_bin(),
        user_id=member_user.user_id,
        role=TriageRole.MEMBER,
        staff_type=StaffType.TRIAGE,
        team_id=team1_id,
        permission_level=TriagePermission.WRITE,
        is_active=True,
    )
    other_member_staff = Staff(
        staff_id=generate_uuid_bin(),
        user_id=other_member_user.user_id,
        role=TriageRole.MEMBER,
        staff_type=StaffType.TRIAGE,
        team_id=team2_id,
        permission_level=TriagePermission.WRITE,
        is_active=True,
    )
    db.add_all([leader_staff, member_staff, other_member_staff])
    db.commit()

    # 1. Admin logs in: should see all 3 staff
    client.current_user["value"] = admin_user
    response = client.get("/triage/team/members")
    assert response.status_code == 200
    items = response.json()
    assert len(items) == 3

    # 2. Leader logs in: should see leader and member (team1_id)
    client.current_user["value"] = leader_user
    response = client.get("/triage/team/members")
    assert response.status_code == 200
    items = response.json()
    assert len(items) == 2
    usernames = {item["username"] for item in items}
    assert "leader" in usernames
    assert "member" in usernames
    assert "other" not in usernames

    # 3. Member logs in: should see only themselves
    client.current_user["value"] = member_user
    response = client.get("/triage/team/members")
    assert response.status_code == 200
    items = response.json()
    assert len(items) == 1
    assert items[0]["username"] == "member"


def test_finished_reports_filtering(client, db):
    # Create finished reports and test filtering
    admin_user = User(
        user_id=generate_uuid_bin(),
        email="admin_fin@cypher.com",
        username="admin_fin",
        password_hash="x",
        full_name="Admin Fin",
        user_type=UserType.ADMIN,
        is_active=True,
    )
    team_id = generate_uuid_bin()
    leader_user = User(
        user_id=generate_uuid_bin(),
        email="leader_fin@cypher.com",
        username="leader_fin",
        password_hash="x",
        full_name="Leader Fin",
        user_type=UserType.STAFF,
        is_active=True,
    )
    member_user = User(
        user_id=generate_uuid_bin(),
        email="member_fin@cypher.com",
        username="member_fin",
        password_hash="x",
        full_name="Member Fin",
        user_type=UserType.STAFF,
        is_active=True,
    )
    other_member_user = User(
        user_id=generate_uuid_bin(),
        email="other_fin@cypher.com",
        username="other_fin",
        password_hash="x",
        full_name="Other Fin",
        user_type=UserType.STAFF,
        is_active=True,
    )
    db.add_all([admin_user, leader_user, member_user, other_member_user])
    db.commit()

    leader_staff = Staff(
        staff_id=generate_uuid_bin(),
        user_id=leader_user.user_id,
        role=TriageRole.LEADER,
        staff_type=StaffType.TRIAGE,
        team_id=team_id,
        permission_level=TriagePermission.FULL_CONTROL,
        is_active=True,
    )
    member_staff = Staff(
        staff_id=generate_uuid_bin(),
        user_id=member_user.user_id,
        role=TriageRole.MEMBER,
        staff_type=StaffType.TRIAGE,
        team_id=team_id,
        permission_level=TriagePermission.WRITE,
        is_active=True,
    )
    other_member_staff = Staff(
        staff_id=generate_uuid_bin(),
        user_id=other_member_user.user_id,
        role=TriageRole.MEMBER,
        staff_type=StaffType.TRIAGE,
        team_id=generate_uuid_bin(),
        permission_level=TriagePermission.WRITE,
        is_active=True,
    )
    db.add_all([leader_staff, member_staff, other_member_staff])
    db.commit()

    # Create Org, Program, Researcher
    org_owner = User(
        user_id=generate_uuid_bin(),
        email="org_owner@cypher.com",
        username="org_owner",
        password_hash="x",
        full_name="Org Owner",
        user_type=UserType.ORG_MEMBER,
        is_active=True,
    )
    researcher_user = User(
        user_id=generate_uuid_bin(),
        email="res_fin@cypher.com",
        username="res_fin",
        password_hash="x",
        full_name="Res Fin",
        user_type=UserType.RESEARCHER,
        is_active=True,
    )
    db.add_all([org_owner, researcher_user])
    db.commit()

    org = Organization(
        organization_id=generate_uuid_bin(),
        owner_id=org_owner.user_id,
        name="Fin Org",
    )
    researcher = Researcher(
        researcher_id=generate_uuid_bin(),
        user_id=researcher_user.user_id,
        onboarding_completed=True,
    )
    db.add_all([org, researcher])
    db.commit()

    program = Program(
        program_id=generate_uuid_bin(),
        organization_id=org.organization_id,
        title="Fin Program",
    )
    db.add(program)
    db.commit()

    # Create reports
    report_leader = Vulnerability_Report(
        report_id=generate_uuid_bin(),
        title="Leader Assigned Report",
        status=ReportStatus.ACCEPTED,
        assigned_staff_id=leader_staff.staff_id,
        researcher_id=researcher.researcher_id,
        program_id=program.program_id,
    )
    report_member = Vulnerability_Report(
        report_id=generate_uuid_bin(),
        title="Member Assigned Report",
        status=ReportStatus.RESOLVED,
        assigned_staff_id=member_staff.staff_id,
        researcher_id=researcher.researcher_id,
        program_id=program.program_id,
    )
    report_other = Vulnerability_Report(
        report_id=generate_uuid_bin(),
        title="Other Assigned Report",
        status=ReportStatus.REJECTED,
        assigned_staff_id=other_member_staff.staff_id,
        researcher_id=researcher.researcher_id,
        program_id=program.program_id,
    )
    db.add_all([report_leader, report_member, report_other])
    db.commit()

    # 1. Admin gets finished reports: should see all 3
    client.current_user["value"] = admin_user
    response = client.get("/triage/finished-reports")
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) == 3

    # 2. Leader gets finished reports: should see reports for themselves and member (team_id)
    client.current_user["value"] = leader_user
    response = client.get("/triage/finished-reports")
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) == 2
    titles = {item["title"] for item in data["items"]}
    assert "Leader Assigned Report" in titles
    assert "Member Assigned Report" in titles

    # 3. Member gets finished reports: should see only their own
    client.current_user["value"] = member_user
    response = client.get("/triage/finished-reports")
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) == 1
    assert data["items"][0]["title"] == "Member Assigned Report"


def test_re_trigger_ai_on_finalized_report(client, db):
    # Create staff user
    staff_user = User(
        user_id=generate_uuid_bin(),
        email="staff_re@cypher.com",
        username="staff_re",
        password_hash="x",
        full_name="Staff Re",
        user_type=UserType.STAFF,
        is_active=True,
    )
    db.add(staff_user)
    db.commit()

    staff = Staff(
        staff_id=generate_uuid_bin(),
        user_id=staff_user.user_id,
        role=TriageRole.MEMBER,
        staff_type=StaffType.TRIAGE,
        permission_level=TriagePermission.WRITE,
        is_active=True,
    )
    db.add(staff)
    db.commit()

    # Create Org, Program, Researcher
    org_owner = User(
        user_id=generate_uuid_bin(),
        email="org_owner_re@cypher.com",
        username="org_owner_re",
        password_hash="x",
        full_name="Org Owner Re",
        user_type=UserType.ORG_MEMBER,
        is_active=True,
    )
    researcher_user = User(
        user_id=generate_uuid_bin(),
        email="res_re@cypher.com",
        username="res_re",
        password_hash="x",
        full_name="Res Re",
        user_type=UserType.RESEARCHER,
        is_active=True,
    )
    db.add_all([org_owner, researcher_user])
    db.commit()

    org = Organization(
        organization_id=generate_uuid_bin(),
        owner_id=org_owner.user_id,
        name="Re Org",
    )
    researcher = Researcher(
        researcher_id=generate_uuid_bin(),
        user_id=researcher_user.user_id,
        onboarding_completed=True,
    )
    db.add_all([org, researcher])
    db.commit()

    program = Program(
        program_id=generate_uuid_bin(),
        organization_id=org.organization_id,
        title="Re Program",
    )
    db.add(program)
    db.commit()

    # Create a finalized report (status=ReportStatus.ACCEPTED)
    finalized_report = Vulnerability_Report(
        report_id=generate_uuid_bin(),
        title="Finalized Report",
        status=ReportStatus.ACCEPTED,
        assigned_staff_id=staff.staff_id,
        researcher_id=researcher.researcher_id,
        program_id=program.program_id,
    )
    db.add(finalized_report)
    db.commit()

    # Log in as staff
    client.current_user["value"] = staff_user

    report_id_str = bin_to_uuid(finalized_report.report_id)

    # Triggering re-analyze should return 400 Bad Request
    response = client.post(f"/triage/{report_id_str}/re-analyze")
    assert response.status_code == 400
    assert "Cannot re-trigger AI analysis on a finalized report" in response.json()["detail"]

