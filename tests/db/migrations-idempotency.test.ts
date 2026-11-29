import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATIONS_DIR = path.resolve(process.cwd(), "supabase/migrations");

describe("Supabase SQL migrations idempotency", () => {
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  it("finds expected migration files", () => {
    expect(files.length).toBeGreaterThanOrEqual(2);
    expect(files).toContain("001_initial_schema.sql");
    expect(files).toContain("002_add_english_patient_language.sql");
  });

  it("precedes every CREATE POLICY with DROP POLICY IF EXISTS for the same policy and table", () => {
    for (const file of files) {
      const sql = readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
      const createPolicyRegex =
        /create\s+policy\s+"([^"]+)"\s+on\s+([a-zA-Z0-9_.]+)/gi;

      const matches = [...sql.matchAll(createPolicyRegex)];
      for (const match of matches) {
        const policyName = match[1];
        const tableName = match[2];
        const precedingSql = sql.slice(0, match.index ?? 0);
        const dropRegex = new RegExp(
          `drop\\s+policy\\s+if\\s+exists\\s+"${policyName}"\\s+on\\s+${tableName.replace(".", "\\.")}\\s*;`,
          "i"
        );
        expect(
          dropRegex.test(precedingSql),
          `${file}: policy "${policyName}" on ${tableName} must be preceded by DROP POLICY IF EXISTS`
        ).toBe(true);
      }
    }
  });

  it("guards CREATE TABLE, CREATE INDEX, CREATE EXTENSION, and ADD CONSTRAINT statements idempotently", () => {
    for (const file of files) {
      const sql = readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");

      const unguardedTables = [...sql.matchAll(/create\s+table\s+(?!if\s+not\s+exists\b)/gi)];
      expect(unguardedTables, `${file}: unguarded CREATE TABLE`).toHaveLength(0);

      const unguardedIndexes = [...sql.matchAll(/create\s+(?:unique\s+)?index\s+(?!if\s+not\s+exists\b)/gi)];
      expect(unguardedIndexes, `${file}: unguarded CREATE INDEX`).toHaveLength(0);

      const unguardedExtensions = [...sql.matchAll(/create\s+extension\s+(?!if\s+not\s+exists\b)/gi)];
      expect(unguardedExtensions, `${file}: unguarded CREATE EXTENSION`).toHaveLength(0);

      const addConstraints = [
        ...sql.matchAll(/add\s+constraint\s+([a-zA-Z0-9_]+)/gi),
      ];
      for (const match of addConstraints) {
        const constraintName = match[1];
        const precedingSql = sql.slice(0, match.index ?? 0);
        const dropConstraintRegex = new RegExp(
          `drop\\s+constraint\\s+if\\s+exists\\s+${constraintName}\\b`,
          "i"
        );
        expect(
          dropConstraintRegex.test(precedingSql),
          `${file}: ADD CONSTRAINT ${constraintName} must be preceded by DROP CONSTRAINT IF EXISTS`
        ).toBe(true);
      }
    }
  });
});
