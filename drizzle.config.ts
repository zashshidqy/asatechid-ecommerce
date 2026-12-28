import { defineConfig } from "drizzle-kit";

const databaseUrl = process.env.DATABASE_URL?.trim();

export default defineConfig({
	schema: "./src/lib/db/schema/index.ts",
	out: "./drizzle",
	dialect: "postgresql",
	...(databaseUrl ? { dbCredentials: { url: databaseUrl } } : {}),
	strict: true,
	verbose: true,
});
