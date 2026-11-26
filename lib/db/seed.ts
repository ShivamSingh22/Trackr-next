// Run with: npm run db:seed
// Creates a demo workspace so you have data to look at. Safe to re-run (wipes first).
import { drizzle } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";
import bcrypt from "bcryptjs";
import * as schema from "./schema";

const db = drizzle(
  createClient({
    url: process.env.DATABASE_URL ?? "file:local.db",
    authToken: process.env.DATABASE_AUTH_TOKEN,
  }),
  { schema },
);

const titles = [
  "Set up CI pipeline with GitHub Actions",
  "Login page is not responsive on mobile",
  "Add keyboard shortcuts for issue navigation",
  "Migrate images to next/image",
  "Dark mode flickers on first load",
  "Write E2E tests for issue creation",
  "Rate limit the public webhook endpoint",
  "Kanban board drag and drop",
  "Improve empty states",
  "Add OG images for shared issue links",
  "Fix N+1 query on issues list",
  "Audit bundle size of the board page",
];

async function main() {
  console.log("Seeding…");
  // Delete children before parents (FKs)
  await db.delete(schema.comments);
  await db.delete(schema.issues);
  await db.delete(schema.projects);
  await db.delete(schema.memberships);
  await db.delete(schema.workspaces);
  await db.delete(schema.users);

  const passwordHash = await bcrypt.hash("password123", 10);
  const [alice, bob] = await db
    .insert(schema.users)
    .values([
      { name: "Alice Demo", email: "alice@example.com", passwordHash },
      { name: "Bob Demo", email: "bob@example.com", passwordHash },
    ])
    .returning();

  const [ws] = await db
    .insert(schema.workspaces)
    .values({ slug: "acme", name: "Acme Inc", issueCounter: titles.length })
    .returning();

  await db.insert(schema.memberships).values([
    { userId: alice.id, workspaceId: ws.id, role: "owner" },
    { userId: bob.id, workspaceId: ws.id, role: "member" },
  ]);

  const [web] = await db
    .insert(schema.projects)
    .values({ workspaceId: ws.id, key: "WEB", name: "Web App" })
    .returning();

  await db.insert(schema.issues).values(
    titles.map((title, i) => ({
      workspaceId: ws.id,
      projectId: web.id,
      number: i + 1,
      title,
      description: `Details for "${title}".`,
      status: schema.ISSUE_STATUSES[i % schema.ISSUE_STATUSES.length],
      priority: i % 5,
      assigneeId: i % 3 === 0 ? null : i % 2 ? alice.id : bob.id,
      creatorId: alice.id,
    })),
  );

  console.log("Done. Log in as alice@example.com / password123");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
