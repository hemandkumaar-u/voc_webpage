import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { connectDB, disconnectDB } from '../config/db.config';
import { errorMiddleware, notFoundMiddleware } from '../middleware/error.middleware';
import { Announcement } from '../models/announcement.model';
import { Application } from '../models/application.model';
import { BadgeRequest } from '../models/badgeRequest.model';
import { Counter } from '../models/counter.model';
import { EquipmentItem, EquipmentLoan } from '../models/equipmentLoan.model';
import { Event } from '../models/event.model';
import { Gallery } from '../models/gallery.model';
import { Patrol } from '../models/patrol.model';
import { SiteContent } from '../models/siteContent.model';
import { TeamMember } from '../models/teamMember.model';
import { Session, User } from '../models/user.model';
import rootRouter from '../routes/index.route';

function createTestApp(): Express {
  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use('/api/', rootRouter);
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);
  return app;
}

async function clearTestCollections(): Promise<void> {
  if (!mongoose.connection.name.endsWith('_test')) {
    throw new Error(`Refusing to clear non-test database: ${mongoose.connection.name}`);
  }
  await Promise.all([
    Announcement.deleteMany({}),
    Application.deleteMany({}),
    BadgeRequest.deleteMany({}),
    Counter.deleteMany({}),
    EquipmentItem.deleteMany({}),
    EquipmentLoan.deleteMany({}),
    Event.deleteMany({}),
    Gallery.deleteMany({}),
    Patrol.deleteMany({}),
    SiteContent.deleteMany({}),
    TeamMember.deleteMany({}),
    Session.deleteMany({}),
    User.deleteMany({}),
  ]);
}

describe('VOC Scout Group Backend REST API', () => {
  const app = createTestApp();

  let adminToken = '';
  let adminId = '';
  let leaderToken = '';
  let memberToken = '';
  let memberId = '';
  let memberScoutId = '';

  beforeAll(async () => {
    await connectDB();
    await clearTestCollections();

    const admin = await User.create({
      scoutId: 'VOC-ADMIN-TEST',
      name: 'Test Admin',
      email: 'admin@vocscouts-test.org',
      password: 'Password@123',
      role: 'admin',
      unit: 'admin',
      isRailwayWard: true,
    });
    adminId = admin._id.toString();

    await User.create({
      scoutId: 'VOC-LEADER-TEST',
      name: 'Test Scouter Leader',
      email: 'leader@vocscouts-test.org',
      password: 'Password@123',
      role: 'scouter_leader',
      unit: 'leader',
      isRailwayWard: true,
    });

    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@vocscouts-test.org', password: 'Password@123', role: 'admin' });
    adminToken = adminLogin.body.data.token;

    const leaderLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ scoutId: 'VOC-LEADER-TEST', password: 'Password@123', role: 'leader' });
    leaderToken = leaderLogin.body.data.token;
  });

  afterAll(async () => {
    await clearTestCollections();
    await disconnectDB();
  });

  describe('Health & 404 Handling', () => {
    it('returns healthy status from GET /api/health and GET /api/v1/health', async () => {
      const rootRes = await request(app).get('/api/health');
      expect(rootRes.status).toBe(200);
      expect(rootRes.body.success).toBe(true);
      expect(rootRes.body.data.status).toBe('ok');

      const v1Res = await request(app).get('/api/v1/health');
      expect(v1Res.status).toBe(200);
      expect(v1Res.body.success).toBe(true);
      expect(v1Res.body.data.status).toBe('ok');
    });

    it('returns 404 JSON envelope for unknown routes', async () => {
      const res = await request(app).get('/api/v1/does-not-exist');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Auth & Users (/api/v1/auth, /api/v1/users)', () => {
    it('rejects invalid registration payload with 400 validation errors', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({ name: 'A', email: 'not-an-email', password: '123' });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(Array.isArray(res.body.errors)).toBe(true);
    });

    it('blocks self-registration as admin', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Sneaky User',
          email: 'sneaky@vocscouts-test.org',
          password: 'Password@123',
          role: 'admin',
        });
      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('registers a new scout using role alias and generates VOC-SCOUT scoutId', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Arjun Kumar',
          email: 'arjun@vocscouts-test.org',
          password: 'Password@123',
          role: 'scout',
          isRailwayWard: true,
          employeeId: 'ICF-10023',
          department: 'Shell Division',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user.role).toBe('scout_guide');
      expect(res.body.data.user.unit).toBe('scout');
      expect(res.body.data.user.scoutId).toMatch(/^VOC-SCOUT-\d{4}-0001$/);

      memberToken = res.body.data.token;
      memberId = res.body.data.user.id;
      memberScoutId = res.body.data.user.scoutId;
    });

    it('rejects duplicate email registration with 409', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Arjun Duplicate',
          email: 'arjun@vocscouts-test.org',
          password: 'Password@123',
          role: 'scout_guide',
        });
      expect(res.status).toBe(409);
    });

    it('logs in with scoutId and enforces role verification', async () => {
      const wrongRole = await request(app)
        .post('/api/v1/auth/login')
        .send({ scoutId: memberScoutId, password: 'Password@123', role: 'admin' });
      expect(wrongRole.status).toBe(403);

      const wrongPass = await request(app)
        .post('/api/v1/auth/login')
        .send({ scoutId: memberScoutId, password: 'WrongPassword' });
      expect(wrongPass.status).toBe(401);

      const ok = await request(app)
        .post('/api/v1/auth/login')
        .send({ scoutId: memberScoutId, password: 'Password@123', role: 'scout_guide' });
      expect(ok.status).toBe(200);
      expect(ok.body.data.token).toBeTruthy();
    });

    it('fetches and updates authenticated profile and changes password', async () => {
      const unauth = await request(app).get('/api/v1/users/me');
      expect(unauth.status).toBe(401);

      const me = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${memberToken}`);
      expect(me.status).toBe(200);
      expect(me.body.data.scoutId).toBe(memberScoutId);

      const updated = await request(app)
        .patch('/api/v1/users/profile')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ phone: '9876543210', address: 'ICF South Colony, Chennai' });
      expect(updated.status).toBe(200);
      expect(updated.body.data.phone).toBe('9876543210');

      const badChange = await request(app)
        .patch('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ currentPassword: 'Wrong', newPassword: 'NewPassword@123' });
      expect(badChange.status).toBe(400);

      const goodChange = await request(app)
        .patch('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ currentPassword: 'Password@123', newPassword: 'NewPassword@123' });
      expect(goodChange.status).toBe(200);

      const relogin = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'arjun@vocscouts-test.org', password: 'NewPassword@123' });
      expect(relogin.status).toBe(200);
      memberToken = relogin.body.data.token;
    });

    it('rejects empty google credential with 400 and returns 503 when GOOGLE_CLIENT_ID is unset', async () => {
      const bad = await request(app).post('/api/v1/auth/google').send({});
      expect(bad.status).toBe(400);

      const unconfigured = await request(app)
        .post('/api/v1/auth/google')
        .send({ credential: 'fake-token' });
      expect([401, 503]).toContain(unconfigured.status);
    });

    it('tracks JWT sessions in MongoDB and revokes the token immediately on logout', async () => {
      const tempLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'admin@vocscouts-test.org', password: 'Password@123', role: 'admin' });
      expect(tempLogin.status).toBe(200);
      expect(tempLogin.body.data.session.id).toBeTruthy();
      const tempToken = tempLogin.body.data.token;
      const setCookie = tempLogin.headers['set-cookie'];
      expect(setCookie).toBeTruthy();

      const sessions = await request(app)
        .get('/api/v1/auth/sessions')
        .set('Authorization', `Bearer ${tempToken}`);
      expect(sessions.status).toBe(200);
      expect(sessions.body.data.some((s: { isCurrent: boolean }) => s.isCurrent)).toBe(true);

      const logoutRes = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${tempToken}`);
      expect(logoutRes.status).toBe(200);

      const afterLogout = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${tempToken}`);
      expect(afterLogout.status).toBe(401);
    });
  });

  describe('Membership Applications (/api/v1/applications)', () => {
    let appRecordId = '';

    it('requires employeeId when isRailwayWard is true', async () => {
      const res = await request(app).post('/api/v1/applications').send({
        fullName: 'Karthik V',
        email: 'karthik.app@vocscouts-test.org',
        phone: '9876500001',
        dob: '2018-05-12',
        gender: 'male',
        isRailwayWard: true,
        address: 'ICF North Colony',
        guardianName: 'Venkatesh',
        guardianPhone: '9876500002',
      });
      expect(res.status).toBe(400);
    });

    it('submits public application, auto-assigns cub_bulbul section, and generates VOC-APP ID', async () => {
      const res = await request(app).post('/api/v1/applications').send({
        fullName: 'Karthik V',
        email: 'karthik.app@vocscouts-test.org',
        phone: '9876500001',
        dob: '2018-05-12',
        gender: 'male',
        unit: 'cub',
        isRailwayWard: true,
        employeeId: 'ICF-EMP-554',
        department: 'Furnishing',
        address: 'ICF North Colony, Chennai',
        guardianName: 'Venkatesh',
        guardianPhone: '9876500002',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.applicationId).toMatch(/^VOC-APP-\d{4}-0001$/);
      expect(res.body.data.section).toBe('cub_bulbul');
      expect(res.body.data.status).toBe('pending');
      appRecordId = res.body.data._id;
    });

    it('submits a second pending application for admin KPI checks', async () => {
      const res = await request(app).post('/api/v1/applications').send({
        fullName: 'Priya S',
        email: 'priya.app@vocscouts-test.org',
        phone: '9876500011',
        dob: '2006-03-10',
        gender: 'female',
        isRailwayWard: false,
        address: 'Perambur, Chennai',
        guardianName: 'Sundar',
        guardianPhone: '9876500012',
      });
      expect(res.status).toBe(201);
      expect(res.body.data.applicationId).toMatch(/^VOC-APP-\d{4}-0002$/);
      expect(res.body.data.section).toBe('rover_ranger');
    });

    it('blocks members from listing applications and allows leader approval with user provisioning', async () => {
      const forbidden = await request(app)
        .get('/api/v1/applications')
        .set('Authorization', `Bearer ${memberToken}`);
      expect(forbidden.status).toBe(403);

      const list = await request(app)
        .get('/api/v1/applications')
        .set('Authorization', `Bearer ${leaderToken}`);
      expect(list.status).toBe(200);
      expect(list.body.meta.total).toBe(2);

      const detail = await request(app)
        .get(`/api/v1/applications/${appRecordId}`)
        .set('Authorization', `Bearer ${leaderToken}`);
      expect(detail.status).toBe(200);
      expect(detail.body.data.fullName).toBe('Karthik V');

      const approved = await request(app)
        .patch(`/api/v1/applications/${appRecordId}/status`)
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({
          status: 'approved',
          reviewRemarks: 'Verified employee ward card',
          provisionUser: true,
        });
      expect(approved.status).toBe(200);
      expect(approved.body.data.application.status).toBe('approved');
      expect(approved.body.data.application.provisionedScoutId).toMatch(/^ICF-\d{4}-\d{4}$/);
      expect(approved.body.data.provisionedCredentials.tempPassword).toBeTruthy();
    });
  });

  describe('Events & Calendar (/api/v1/events)', () => {
    let eventId = '';

    it('creates, filters, retrieves, updates, and manages RSVPs for events', async () => {
      const start = new Date();
      start.setUTCDate(start.getUTCDate() + 14);
      const monthKey = `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, '0')}`;

      const created = await request(app)
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({
          title: 'ICF Annual Pioneering Camp',
          description: 'Overnight camp focused on knots, lashings, and railway service.',
          section: 'scout_guide',
          category: 'camp',
          status: 'upcoming',
          startDate: start.toISOString(),
          venue: 'ICF Scouting Grounds',
          maxParticipants: 40,
          requiresRailwayConcession: true,
        });

      expect(created.status).toBe(201);
      eventId = created.body.data._id;

      const list = await request(app).get(
        `/api/v1/events?section=scout_guide&category=camp&status=upcoming&month=${monthKey}&search=Pioneering`,
      );
      expect(list.status).toBe(200);
      expect(list.body.data).toHaveLength(1);
      expect(list.body.meta.total).toBe(1);

      const detail = await request(app).get(`/api/v1/events/${eventId}`);
      expect(detail.status).toBe(200);
      expect(detail.body.data.title).toBe('ICF Annual Pioneering Camp');

      const rsvp = await request(app)
        .post(`/api/v1/events/${eventId}/register`)
        .set('Authorization', `Bearer ${memberToken}`);
      expect(rsvp.status).toBe(200);
      expect(rsvp.body.data.registrationCount).toBe(1);

      const dupRsvp = await request(app)
        .post(`/api/v1/events/${eventId}/register`)
        .set('Authorization', `Bearer ${memberToken}`);
      expect(dupRsvp.status).toBe(409);

      const cancelRsvp = await request(app)
        .delete(`/api/v1/events/${eventId}/register`)
        .set('Authorization', `Bearer ${memberToken}`);
      expect(cancelRsvp.status).toBe(200);
      expect(cancelRsvp.body.data.registrationCount).toBe(0);

      const updated = await request(app)
        .patch(`/api/v1/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ venue: 'VOC Main Den Grounds' });
      expect(updated.status).toBe(200);
      expect(updated.body.data.venue).toBe('VOC Main Den Grounds');
    });

    it('creates and deletes a temporary event', async () => {
      const temp = await request(app)
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Temp Rally',
          description: 'Temporary event for delete test',
          category: 'rally',
          startDate: new Date(Date.now() + 86400000).toISOString(),
          venue: 'ICF Hall',
        });
      expect(temp.status).toBe(201);

      const deleted = await request(app)
        .delete(`/api/v1/events/${temp.body.data._id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleted.status).toBe(200);
    });
  });

  describe('Gallery & Media Hub (/api/v1/gallery)', () => {
    let pendingItemId = '';
    let adminItemId = '';

    it('defaults approved=false for members and approved=true for admins', async () => {
      const memberUpload = await request(app)
        .post('/api/v1/gallery')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          title: 'Campfire Night',
          mediaUrl: 'https://res.cloudinary.com/demo/image/upload/campfire.jpg',
          section: 'scout_guide',
          category: 'camp',
        });
      expect(memberUpload.status).toBe(201);
      expect(memberUpload.body.data.approved).toBe(false);
      pendingItemId = memberUpload.body.data._id;

      const adminUpload = await request(app)
        .post('/api/v1/gallery')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'District Flag Hoisting',
          mediaUrl: 'https://res.cloudinary.com/demo/image/upload/flag.jpg',
          section: 'all',
          category: 'heritage',
        });
      expect(adminUpload.status).toBe(201);
      expect(adminUpload.body.data.approved).toBe(true);
      adminItemId = adminUpload.body.data._id;

      const publicList = await request(app).get('/api/v1/gallery');
      expect(publicList.status).toBe(200);
      expect(publicList.body.data).toHaveLength(1);
      expect(publicList.body.data[0].title).toBe('District Flag Hoisting');

      const pendingList = await request(app)
        .get('/api/v1/gallery/pending')
        .set('Authorization', `Bearer ${leaderToken}`);
      expect(pendingList.status).toBe(200);
      expect(pendingList.body.data).toHaveLength(1);
      expect(pendingList.body.data[0]._id).toBe(pendingItemId);
    });

    it('approves pending item and deletes gallery item', async () => {
      const approved = await request(app)
        .patch(`/api/v1/gallery/${pendingItemId}/approve`)
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({ approved: true });
      expect(approved.status).toBe(200);
      expect(approved.body.data.approved).toBe(true);

      const publicList = await request(app).get('/api/v1/gallery?category=camp');
      expect(publicList.status).toBe(200);
      expect(publicList.body.data).toHaveLength(1);

      const deleted = await request(app)
        .delete(`/api/v1/gallery/${adminItemId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleted.status).toBe(200);
    });
  });

  describe('Badges, Advancement & Hall of Fame (/api/v1/badges)', () => {
    let honorReqId = '';
    let pendingReqId = '';

    it('submits badge requests, tracks member progress, and publishes approved honors', async () => {
      const honorReq = await request(app)
        .post('/api/v1/badges/request')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          badgeName: 'Rashtrapati Scout Award',
          stage: 'rashtrapati_award',
          section: 'scout_guide',
          batchYear: 2026,
        });
      expect(honorReq.status).toBe(201);
      expect(honorReq.body.data.isHonor).toBe(true);
      honorReqId = honorReq.body.data._id;

      const sopanReq = await request(app)
        .post('/api/v1/badges/request')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          badgeType: 'proficiency',
          badgeName: 'First Aid Proficiency',
          stage: 'proficiency',
        });
      expect(sopanReq.status).toBe(201);
      pendingReqId = sopanReq.body.data._id;

      const progress = await request(app)
        .get('/api/v1/badges/my-progress')
        .set('Authorization', `Bearer ${memberToken}`);
      expect(progress.status).toBe(200);
      expect(progress.body.data.summary.total).toBe(2);
      expect(progress.body.data.summary.pending).toBe(2);

      const honorsBefore = await request(app).get('/api/v1/badges/honors');
      expect(honorsBefore.status).toBe(200);
      expect(honorsBefore.body.data).toHaveLength(0);

      const requestsList = await request(app)
        .get('/api/v1/badges/requests?status=pending')
        .set('Authorization', `Bearer ${leaderToken}`);
      expect(requestsList.status).toBe(200);
      expect(requestsList.body.meta.total).toBe(2);

      const approved = await request(app)
        .patch(`/api/v1/badges/requests/${honorReqId}`)
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({ status: 'approved', remarks: 'Verified at District HQ' });
      expect(approved.status).toBe(200);

      const honorsAfter = await request(app).get('/api/v1/badges/honors');
      expect(honorsAfter.status).toBe(200);
      expect(honorsAfter.body.data).toHaveLength(1);
      expect(honorsAfter.body.data[0].badgeName).toBe('Rashtrapati Scout Award');

      const memberProfile = await request(app)
        .get('/api/v1/users/me')
        .set('Authorization', `Bearer ${memberToken}`);
      expect(memberProfile.body.data.rank).toBe('Rashtrapati Scout Award');

      const revision = await request(app)
        .patch(`/api/v1/badges/requests/${pendingReqId}`)
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({ status: 'revision', remarks: 'Attach practical assessment sheet' });
      expect(revision.status).toBe(200);
      expect(revision.body.data.status).toBe('revision');
    });
  });

  describe('Patrol Corner & Leaderboard (/api/v1/patrols)', () => {
    it('creates patrols, sorts standings by points descending, updates, and deletes', async () => {
      const tiger = await request(app)
        .post('/api/v1/patrols')
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({
          name: 'Tiger Patrol',
          points: 300,
          attendancePercent: 90,
          badgeCount: 10,
          leader: memberId,
          members: [memberId],
        });
      const eagle = await request(app)
        .post('/api/v1/patrols')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Eagle Patrol', points: 450, attendancePercent: 95, badgeCount: 14 });
      expect(tiger.status).toBe(201);
      expect(tiger.body.data.leader.name).toBe('Arjun Kumar');
      expect(tiger.body.data.members).toHaveLength(1);
      expect(eagle.status).toBe(201);

      const rejectAdminInPatrol = await request(app)
        .post('/api/v1/patrols')
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({ name: 'Invalid Patrol', leader: adminId });
      expect(rejectAdminInPatrol.status).toBe(400);

      const tlRes = await request(app)
        .put('/api/v1/patrols/troop-leadership')
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({ troopLeaderId: memberId, assistantTroopLeaderName: 'Assistant TL Test' });
      expect(tlRes.status).toBe(200);
      expect(tlRes.body.data.troopLeaderName).toBe('Arjun Kumar');
      expect(tlRes.body.data.assistantTroopLeaderName).toBe('Assistant TL Test');

      const standings = await request(app).get('/api/v1/patrols');
      expect(standings.status).toBe(200);
      expect(standings.body.data[0].name).toBe('Eagle Patrol');
      expect(standings.body.data[0].rank).toBe(1);

      const updated = await request(app)
        .patch(`/api/v1/patrols/${tiger.body.data._id}`)
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({ points: 500, weeklyDuties: ['Flag Duty'] });
      expect(updated.status).toBe(200);

      const reordered = await request(app).get('/api/v1/patrols');
      expect(reordered.body.data[0].name).toBe('Tiger Patrol');

      const deleted = await request(app)
        .delete(`/api/v1/patrols/${eagle.body.data._id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleted.status).toBe(200);
    });
  });

  describe('Quartermaster & Equipment Loans (/api/v1/quartermaster)', () => {
    it('tracks inventory stock atomically across loan request, issue, and return', async () => {
      const itemRes = await request(app)
        .post('/api/v1/quartermaster/items')
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({
          name: 'Patrol Dome Tent',
          code: 'EQ-TENT-99',
          category: 'tent',
          totalQuantity: 5,
        });
      expect(itemRes.status).toBe(201);
      expect(itemRes.body.data.availableQuantity).toBe(5);
      const itemId = itemRes.body.data._id;

      const items = await request(app)
        .get('/api/v1/quartermaster/items')
        .set('Authorization', `Bearer ${memberToken}`);
      expect(items.status).toBe(200);
      expect(items.body.data).toHaveLength(1);

      const tooMany = await request(app)
        .post('/api/v1/quartermaster/loans')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          item: itemId,
          quantity: 10,
          purpose: 'District Camp',
          dueDate: new Date(Date.now() + 7 * 86400000).toISOString(),
        });
      expect(tooMany.status).toBe(400);

      const loanRes = await request(app)
        .post('/api/v1/quartermaster/loans')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          item: itemId,
          quantity: 2,
          purpose: 'Annual Camp Pitching',
          dueDate: new Date(Date.now() + 7 * 86400000).toISOString(),
        });
      expect(loanRes.status).toBe(201);
      expect(loanRes.body.data.loanId).toMatch(/^VOC-QM-\d{4}-0001$/);
      const loanId = loanRes.body.data._id;

      const myLoans = await request(app)
        .get('/api/v1/quartermaster/my-loans')
        .set('Authorization', `Bearer ${memberToken}`);
      expect(myLoans.status).toBe(200);
      expect(myLoans.body.data).toHaveLength(1);

      const issued = await request(app)
        .patch(`/api/v1/quartermaster/loans/${loanId}/status`)
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({ status: 'issued', remarks: 'Issued with pegs' });
      expect(issued.status).toBe(200);
      expect(issued.body.data.item.availableQuantity).toBe(3);

      const returned = await request(app)
        .patch(`/api/v1/quartermaster/loans/${loanId}/status`)
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({ status: 'returned', remarks: 'Returned in good condition' });
      expect(returned.status).toBe(200);
      expect(returned.body.data.item.availableQuantity).toBe(5);
    });
  });

  describe('Announcements (/api/v1/announcements)', () => {
    it('serves only active announcements publicly ordered by priority', async () => {
      const a1 = await request(app)
        .post('/api/v1/announcements')
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({ title: 'Low Notice', message: 'Routine meeting', priority: 'low', isActive: true });
      const a2 = await request(app)
        .post('/api/v1/announcements')
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({ title: 'Urgent Notice', message: 'Parade at 6 AM', priority: 'urgent', isActive: true });
      await request(app)
        .post('/api/v1/announcements')
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({ title: 'Hidden Notice', message: 'Draft', priority: 'high', isActive: false });

      const active = await request(app).get('/api/v1/announcements/active');
      expect(active.status).toBe(200);
      expect(active.body.data).toHaveLength(2);
      expect(active.body.data[0].title).toBe('Urgent Notice');

      const all = await request(app)
        .get('/api/v1/announcements')
        .set('Authorization', `Bearer ${leaderToken}`);
      expect(all.status).toBe(200);
      expect(all.body.data).toHaveLength(3);

      const updated = await request(app)
        .patch(`/api/v1/announcements/${a1.body.data._id}`)
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({ priority: 'high' });
      expect(updated.status).toBe(200);

      const deleted = await request(app)
        .delete(`/api/v1/announcements/${a2.body.data._id}`)
        .set('Authorization', `Bearer ${leaderToken}`);
      expect(deleted.status).toBe(200);
    });
  });

  describe('Tech Team, Leadership & Alumni (/api/v1/team)', () => {
    it('enforces admin-only writes and filters public queries by group and category', async () => {
      const leaderDenied = await request(app)
        .post('/api/v1/team')
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({ name: 'Unauthorized', role: 'Dev', group: 'tech_team' });
      expect(leaderDenied.status).toBe(403);

      const dev = await request(app)
        .post('/api/v1/team')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'K. Vignesh',
          roles: ['Lead Full-Stack Developer', 'UI/UX Reviewer'],
          group: 'tech_team',
          categories: ['frontend', 'backend_devops'],
          scoutRankOrBatch: 'Rover Scout - 2022',
        });
      const mentor = await request(app)
        .post('/api/v1/team')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Shri. R. Swaminathan',
          role: 'District Commissioner',
          group: 'leadership',
          category: 'mentor',
        });
      expect(dev.status).toBe(201);
      expect(dev.body.data.roles).toEqual(['Lead Full-Stack Developer', 'UI/UX Reviewer']);
      expect(dev.body.data.categories).toEqual(['frontend', 'backend_devops']);
      expect(mentor.status).toBe(201);

      const filtered = await request(app).get('/api/v1/team?group=tech_team&category=frontend');
      expect(filtered.status).toBe(200);
      expect(filtered.body.data).toHaveLength(1);
      expect(filtered.body.data[0].name).toBe('K. Vignesh');

      const filteredSecond = await request(app).get('/api/v1/team?group=tech_team&category=backend_devops');
      expect(filteredSecond.status).toBe(200);
      expect(filteredSecond.body.data).toHaveLength(1);
      expect(filteredSecond.body.data[0].name).toBe('K. Vignesh');

      const updated = await request(app)
        .patch(`/api/v1/team/${dev.body.data._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ contributions: 'Platform architecture and APIs' });
      expect(updated.status).toBe(200);

      const deleted = await request(app)
        .delete(`/api/v1/team/${mentor.body.data._id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleted.status).toBe(200);
    });
  });

  describe('CMS Site Content (/api/v1/content)', () => {
    it('allows admin to save and serve dynamic page texts and images while blocking non-admins', async () => {
      const denied = await request(app)
        .put('/api/v1/content/home')
        .set('Authorization', `Bearer ${leaderToken}`)
        .send({ texts: { heroTitle: 'Unauthorized Edit' } });
      expect(denied.status).toBe(403);

      const saved = await request(app)
        .put('/api/v1/content/home')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          texts: { heroTitle: 'Serving ICF Since 1978' },
          images: { heroBannerUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg' },
        });
      expect(saved.status).toBe(200);
      expect(saved.body.data.texts.heroTitle).toBe('Serving ICF Since 1978');

      const single = await request(app).get('/api/v1/content/home');
      expect(single.status).toBe(200);
      expect(single.body.data.images.heroBannerUrl).toBe(
        'https://res.cloudinary.com/demo/image/upload/sample.jpg',
      );

      const all = await request(app).get('/api/v1/content');
      expect(all.status).toBe(200);
      expect(all.body.data.home.texts.heroTitle).toBe('Serving ICF Since 1978');
    });
  });

  describe('Admin Dashboard Overview (/api/v1/admin)', () => {
    it('blocks members and returns aggregated KPIs and roster to admin', async () => {
      const denied = await request(app)
        .get('/api/v1/admin/stats')
        .set('Authorization', `Bearer ${memberToken}`);
      expect(denied.status).toBe(403);

      const stats = await request(app)
        .get('/api/v1/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(stats.status).toBe(200);
      expect(stats.body.data.totalActiveScouts).toBe(2);
      expect(stats.body.data.scoutsBySection.scout_guide).toBe(1);
      expect(stats.body.data.scoutsBySection.cub_bulbul).toBe(1);
      expect(stats.body.data.upcomingEventsCount).toBe(1);
      expect(stats.body.data.pendingApplications).toBe(1);

      const roster = await request(app)
        .get('/api/v1/admin/roster?search=Arjun')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(roster.status).toBe(200);
      expect(roster.body.data).toHaveLength(1);

      const roleUpdate = await request(app)
        .patch(`/api/v1/admin/users/${memberId}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'rover' });
      expect(roleUpdate.status).toBe(200);
      expect(roleUpdate.body.data.role).toBe('rover_ranger');
      expect(roleUpdate.body.data.unit).toBe('rover');

      const selfDeactivate = await request(app)
        .patch(`/api/v1/admin/users/${adminId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false });
      expect(selfDeactivate.status).toBe(400);

      const deactivate = await request(app)
        .patch(`/api/v1/admin/users/${memberId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false });
      expect(deactivate.status).toBe(200);
      expect(deactivate.body.data.isActive).toBe(false);

      const blockedAfterDeactivate = await request(app)
        .get('/api/v1/users/me')
        .set('Authorization', `Bearer ${memberToken}`);
      expect(blockedAfterDeactivate.status).toBe(401);
    });
  });
});
