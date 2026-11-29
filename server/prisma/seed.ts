
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not defined");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Starting TaskFlow seed...");

  // 1. Create organizations
  const acme = await prisma.organization.upsert({
    where: { slug: "acme-studio" },
    update: {},
    create: { name: "Acme Studio", slug: "acme-studio" },
  });

  const orbit = await prisma.organization.upsert({
    where: { slug: "orbit-labs" },
    update: {},
    create: { name: "Orbit Labs", slug: "orbit-labs" },
  });

  // 2. Hash the sample password
  const passwordHash = await bcrypt.hash("Taskflow@123", 12);

  // 3. Create users
  const userData = [
    { name: "Olivia Owner", email: "olivia@taskflow.demo" },
    { name: "Adam Admin", email: "adam@taskflow.demo" },
    { name: "Maya Member", email: "maya@taskflow.demo" },
    { name: "Noah Owner", email: "noah@taskflow.demo" },
  ];

  const users = [];

  for (const user of userData) {
    const createdUser = await prisma.user.upsert({
      where: { email: user.email },
      update: { name: user.name, passwordHash },
      create: { ...user, passwordHash },
    });

    users.push(createdUser);
  }

  const [olivia, adam, maya, noah] = users;

  // 4. Create memberships
  const memberships = [
    { userId: olivia.id, organizationId: acme.id, role: "OWNER" as const },
    { userId: adam.id, organizationId: acme.id, role: "ADMIN" as const },
    { userId: maya.id, organizationId: acme.id, role: "MEMBER" as const },
    { userId: noah.id, organizationId: orbit.id, role: "OWNER" as const },
    { userId: maya.id, organizationId: orbit.id, role: "MEMBER" as const },
  ];

  for (const membership of memberships) {
    await prisma.membership.upsert({
      where: {
        userId_organizationId: {
          userId: membership.userId,
          organizationId: membership.organizationId,
        },
      },
      update: { role: membership.role },
      create: membership,
    });
  }

  // 5. Create three projects
  const projectDefinitions = [
    {
      name: "Website Redesign",
      description: "Redesign the company website.",
      organizationId: acme.id,
    },
    {
      name: "Mobile App",
      description: "Develop the next version of the mobile application.",
      organizationId: acme.id,
    },
    {
      name: "Product Launch",
      description: "Coordinate the new product launch.",
      organizationId: orbit.id,
    },
  ];

  const projects = [];

  for (const definition of projectDefinitions) {
    const existing = await prisma.project.findFirst({
      where: {
        name: definition.name,
        organizationId: definition.organizationId,
      },
    });

    if (existing) {
      await prisma.project.delete({
        where: { id: existing.id },
      });
    }

    const project = await prisma.project.create({
      data: definition,
    });

    projects.push(project);
  }

  // 6. Define 20 tasks
  const taskDefinitions = [
    ["Prepare project requirements", "TODO", "HIGH", 0, olivia.id, maya.id],
    ["Create website wireframes", "TODO", "MEDIUM", 0, adam.id, maya.id],
    ["Research competitor websites", "TODO", "LOW", 0, olivia.id, adam.id],
    ["Design homepage layout", "IN_PROGRESS", "HIGH", 0, olivia.id, adam.id],
    ["Build navigation component", "IN_PROGRESS", "MEDIUM", 0, adam.id, maya.id],
    ["Review typography and colors", "IN_REVIEW", "MEDIUM", 0, olivia.id, adam.id],
    ["Set up responsive layout", "DONE", "HIGH", 0, adam.id, maya.id],
    ["Create login screen", "TODO", "URGENT", 1, olivia.id, maya.id],
    ["Configure API integration", "TODO", "HIGH", 1, adam.id, maya.id],
    ["Build user profile screen", "IN_PROGRESS", "MEDIUM", 1, olivia.id, adam.id],
    ["Implement push notifications", "IN_PROGRESS", "HIGH", 1, adam.id, maya.id],
    ["Test authentication flow", "IN_REVIEW", "URGENT", 1, olivia.id, adam.id],
    ["Initialize mobile project", "DONE", "MEDIUM", 1, adam.id, maya.id],
    ["Prepare launch checklist", "TODO", "HIGH", 2, noah.id, maya.id],
    ["Finalize product messaging", "TODO", "MEDIUM", 2, noah.id, maya.id],
    ["Create launch landing page", "IN_PROGRESS", "HIGH", 2, noah.id, maya.id],
    ["Coordinate marketing assets", "IN_PROGRESS", "MEDIUM", 2, noah.id, maya.id],
    ["Review pricing details", "IN_REVIEW", "URGENT", 2, noah.id, maya.id],
    ["Approve product packaging", "IN_REVIEW", "LOW", 2, noah.id, maya.id],
    ["Complete initial product research", "DONE", "MEDIUM", 2, noah.id, maya.id],
  ] as const;

  for (const [index, task] of taskDefinitions.entries()) {
    const [title, status, priority, projectIndex, creatorId, assigneeId] = task;

    await prisma.task.create({
      data: {
        title,
        status,
        priority,
        position: index,
        projectId: projects[projectIndex].id,
        creatorId,
        assigneeId,
      },
    });
  }

  console.log("TaskFlow seed completed successfully!");
  console.log("Organizations: 2");
  console.log("Users: 4");
  console.log("Memberships: 5");
  console.log("Projects: 3");
  console.log("Tasks: 20");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
