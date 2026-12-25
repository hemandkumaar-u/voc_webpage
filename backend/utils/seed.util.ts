import { connectDB, disconnectDB } from '../config/db.config';
import { Announcement } from '../models/announcement.model';
import { EquipmentItem } from '../models/equipmentLoan.model';
import { Event } from '../models/event.model';
import { Patrol } from '../models/patrol.model';
import { TeamMember } from '../models/teamMember.model';
import { User } from '../models/user.model';

async function seed(): Promise<void> {
  await connectDB();

  const adminEmail = 'admin@vocscouts-icf.org';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      scoutId: 'VOC-ADMIN-001',
      name: 'VOC Group Admin',
      email: adminEmail,
      password: process.env.SEED_ADMIN_PASSWORD || 'Admin@1234',
      role: 'admin',
      unit: 'admin',
      rank: 'Admin',
      isRailwayWard: true,
      employeeId: 'VOC-ADM-001',
      department: 'Southern Railway - ICF District',
    });
    console.log(`Created admin account: ${admin.email} (${admin.scoutId})`);
  }

  const groupAdminEmail = 'vocsgicfsrly@gmail.com';
  const existingGroupAdmin = await User.findOne({ email: groupAdminEmail });
  if (!existingGroupAdmin) {
    const groupAdmin = await User.create({
      scoutId: 'VOC-ADMIN',
      name: 'VOC Scout Group Admin',
      email: groupAdminEmail,
      password: process.env.SEED_GROUP_ADMIN_PASSWORD || 'Admin@1234',
      role: 'admin',
      unit: 'admin',
      rank: 'Admin',
      isRailwayWard: true,
      employeeId: 'VOC-ADMIN',
      department: 'Southern Railway - ICF District',
    });
    console.log(`Created admin account: ${groupAdmin.email} (${groupAdmin.scoutId})`);
  } else {
    existingGroupAdmin.scoutId = 'VOC-ADMIN';
    existingGroupAdmin.role = 'admin';
    existingGroupAdmin.unit = 'admin';
    existingGroupAdmin.rank = 'Admin';
    existingGroupAdmin.isActive = true;
    existingGroupAdmin.password = process.env.SEED_GROUP_ADMIN_PASSWORD || 'Admin@1234';
    await existingGroupAdmin.save();
    console.log(`Updated admin account: ${existingGroupAdmin.email} (${existingGroupAdmin.scoutId})`);
  }

  const leaderEmail = 'leader@vocscouts-icf.org';
  const existingLeader = await User.findOne({ email: leaderEmail });
  if (!existingLeader) {
    await User.create({
      scoutId: 'VOC-LEADER-001',
      name: 'Smt. S. Prema',
      email: leaderEmail,
      password: process.env.SEED_LEADER_PASSWORD || 'Leader@1234',
      role: 'scouter_leader',
      unit: 'leader',
      rank: 'Scout Leader / Guide Captain',
      isRailwayWard: true,
      employeeId: 'ICF-LD-014',
      department: 'ICF Scouting HQ',
    });
    console.log(`Created scouter leader account: ${leaderEmail}`);
  }

  const samplePatrols = [
    {
      name: 'Tiger Patrol',
      section: 'scout_guide' as const,
      motto: 'Ready to Serve',
      leaderName: 'R. Karthik',
      secondLeaderName: 'S. Harish',
      points: 460,
      weeklyDuties: ['Flag Hoisting', 'Den Inspection', 'Pioneer Rope Coil'],
      attendancePercent: 94,
      badgeCount: 18,
    },
    {
      name: 'Eagle Patrol',
      section: 'scout_guide' as const,
      motto: 'Soar Higher',
      leaderName: 'M. Vignesh',
      secondLeaderName: 'A. Deepak',
      points: 435,
      weeklyDuties: ['First Aid Kit Check', 'Logbook Update'],
      attendancePercent: 91,
      badgeCount: 15,
    },
    {
      name: 'Lion Patrol',
      section: 'scout_guide' as const,
      motto: 'Courage and Service',
      leaderName: 'P. Arjun',
      secondLeaderName: 'K. Naveen',
      points: 398,
      weeklyDuties: ['Quartermaster Store Sweep', 'Parade Drill Setup'],
      attendancePercent: 88,
      badgeCount: 12,
    },
  ];

  for (const patrol of samplePatrols) {
    await Patrol.updateOne({ name: patrol.name }, { $setOnInsert: patrol }, { upsert: true });
  }

  const now = new Date();
  const sampleAnnouncements = [
    {
      title: 'Annual ICF District Camp Registrations Open',
      message: 'All Scouts, Guides, Rovers, and Rangers can now RSVP via the Events Calendar portal.',
      priority: 'high' as const,
      section: 'all' as const,
      isActive: true,
      createdBy: admin._id,
    },
    {
      title: 'Swachh Rail Service Drive — Avadi & ICF Halt',
      message: 'Assemble at the Scouting Den by 06:30 AM in full uniform with water bottle and gloves.',
      priority: 'urgent' as const,
      section: 'rover_ranger' as const,
      isActive: true,
      createdBy: admin._id,
    },
    {
      title: 'Rajya Puraskar Testing Camp Schedule Released',
      message: 'Candidates must submit logbooks and proficiency badge records for leader verification.',
      priority: 'normal' as const,
      section: 'scout_guide' as const,
      isActive: true,
      createdBy: admin._id,
    },
  ];

  for (const item of sampleAnnouncements) {
    await Announcement.updateOne({ title: item.title }, { $setOnInsert: item }, { upsert: true });
  }

  const sampleEvents = [
    {
      title: 'ICF District Annual Camp 2027',
      description: 'Three-day residential camp featuring pioneering, hiking, campfire, and railway heritage workshops.',
      section: 'all' as const,
      category: 'camp' as const,
      status: 'upcoming' as const,
      startDate: new Date(now.getTime() + 21 * 24 * 60 * 60 * 1000),
      endDate: new Date(now.getTime() + 23 * 24 * 60 * 60 * 1000),
      venue: 'ICF Scouting Grounds, Chennai',
      maxParticipants: 150,
      requiresRailwayConcession: true,
      createdBy: admin._id,
    },
    {
      title: 'Swachh Rail Cleanliness Drive',
      description: 'Community awareness and cleanliness campaign across ICF and nearby Southern Railway stations.',
      section: 'rover_ranger' as const,
      category: 'railway_service' as const,
      status: 'upcoming' as const,
      startDate: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
      venue: 'Perambur & ICF Railway Station',
      maxParticipants: 60,
      requiresRailwayConcession: false,
      createdBy: admin._id,
    },
    {
      title: 'Cub & Bulbul Thinking Day Rally',
      description: 'Fun-filled rally with action songs, games, and Golden Arrow awareness sessions.',
      section: 'cub_bulbul' as const,
      category: 'rally' as const,
      status: 'upcoming' as const,
      startDate: new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000),
      venue: 'VOC Scout Group Den, ICF',
      maxParticipants: 80,
      requiresRailwayConcession: false,
      createdBy: admin._id,
    },
  ];

  for (const event of sampleEvents) {
    await Event.updateOne({ title: event.title }, { $setOnInsert: event }, { upsert: true });
  }

  const sampleEquipment = [
    {
      name: 'Dome Camping Tent (6-Person)',
      code: 'EQ-TENT-01',
      category: 'tent' as const,
      description: 'Weatherproof patrol camping tent with groundsheet and pegs.',
      totalQuantity: 10,
      availableQuantity: 10,
      condition: 'good' as const,
    },
    {
      name: 'Pioneering Sisal Rope (15m)',
      code: 'EQ-ROPE-01',
      category: 'rope' as const,
      description: 'Standard lashing and tower-building pioneering rope.',
      totalQuantity: 40,
      availableQuantity: 40,
      condition: 'good' as const,
    },
    {
      name: 'Bamboo Scout Stave (1.6m)',
      code: 'EQ-STAV-01',
      category: 'stave' as const,
      description: 'Marked bamboo staves for drill and pioneering.',
      totalQuantity: 60,
      availableQuantity: 60,
      condition: 'good' as const,
    },
    {
      name: 'Patrol Cooking Kit',
      code: 'EQ-COOK-01',
      category: 'cooking_kit' as const,
      description: 'Aluminum vessel set, ladles, stove stand, and serving trays.',
      totalQuantity: 8,
      availableQuantity: 8,
      condition: 'good' as const,
    },
    {
      name: 'Field First Aid Kit',
      code: 'EQ-FAID-01',
      category: 'first_aid' as const,
      description: 'Bandages, antiseptic, splints, and emergency trauma supplies.',
      totalQuantity: 12,
      availableQuantity: 12,
      condition: 'excellent' as const,
    },
  ];

  for (const eq of sampleEquipment) {
    await EquipmentItem.updateOne({ code: eq.code }, { $setOnInsert: eq }, { upsert: true });
  }

  const sampleTeam = [
    {
      name: 'K. Vignesh',
      role: 'Lead Full-Stack Developer & Project Lead',
      group: 'tech_team' as const,
      category: 'frontend' as const,
      scoutRankOrBatch: 'Rover Scout - Rashtrapati Awardee (2022)',
      contributions: 'Architecture, web application, admin portal, and design system integration.',
      order: 1,
    },
    {
      name: 'S. Priyadharshini',
      role: 'Lead UI/UX Designer & Product Lead',
      group: 'tech_team' as const,
      category: 'ui_ux' as const,
      scoutRankOrBatch: 'Ranger - Rajya Puraskar Guide (2023)',
      contributions: 'User research, design system, typography, and section workflows.',
      order: 2,
    },
    {
      name: 'R. Manikandan',
      role: 'Backend & Database Engineer',
      group: 'tech_team' as const,
      category: 'backend_devops' as const,
      scoutRankOrBatch: 'Alumni Rover - Senior Systems Engineer, Southern Railway IT',
      contributions: 'API security, authentication, member roster, and event scheduler.',
      order: 3,
    },
    {
      name: 'M. Arvind',
      role: 'Frontend Developer',
      group: 'tech_team' as const,
      category: 'frontend' as const,
      scoutRankOrBatch: 'Rover Scout - B.Tech Student, ICF Unit',
      contributions: 'Responsive UI, events calendar, and interactive achievements hub.',
      order: 4,
    },
    {
      name: 'Deepa Ramakrishnan',
      role: 'Frontend & QA Engineer',
      group: 'tech_team' as const,
      category: 'frontend' as const,
      scoutRankOrBatch: 'Guide Leader - Technical Writer',
      contributions: 'Form validations, portal accessibility, and documentation.',
      order: 5,
    },
    {
      name: 'T. Saravanan',
      role: 'DevOps & Infrastructure Engineer',
      group: 'tech_team' as const,
      category: 'backend_devops' as const,
      scoutRankOrBatch: 'Alumni Scout - Cloud Systems Specialist',
      contributions: 'CI/CD pipeline, hosting setup, and analytics.',
      order: 6,
    },
    {
      name: 'Shri. R. Swaminathan',
      role: 'District Commissioner, ICF Scout District',
      group: 'leadership' as const,
      category: 'mentor' as const,
      scoutRankOrBatch: 'ICF District HQ',
      contributions: 'Project sponsor and requirements guidance.',
      order: 7,
    },
    {
      name: 'Smt. S. Prema',
      role: 'Scout Leader / Guide Captain',
      group: 'leadership' as const,
      category: 'mentor' as const,
      scoutRankOrBatch: 'VOC Scout Group',
      contributions: 'Functional domain expert and testing.',
      order: 8,
    },
    {
      name: 'Shri. K. Ramalingam',
      role: 'Senior Engineer, Southern Railway IT Division',
      group: 'alumni' as const,
      category: 'mentor' as const,
      scoutRankOrBatch: 'Technical Mentor & Advisor',
      contributions: 'Technical mentorship and server infrastructure.',
      order: 9,
    },
  ];

  for (const member of sampleTeam) {
    await TeamMember.updateOne(
      { name: member.name, group: member.group },
      { $setOnInsert: member },
      { upsert: true },
    );
  }

  console.log('Database seeding completed successfully.');
  await disconnectDB();
}

seed().catch(async (error) => {
  console.error('Seed failed:', error);
  await disconnectDB();
  process.exit(1);
});
