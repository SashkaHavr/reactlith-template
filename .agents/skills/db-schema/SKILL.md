---
name: db-schema
description: PostgreSQL table definitions, foreign keys, relations, and branded database IDs.
---

**Never run the database `push` command.**

1. Group tables by domain in `schema/`. Define each with `snakeCase.table` and spread `baseTable<"table-name">()` into its columns for a branded UUIDv7 `id`, `createdAt`, and `updatedAt`.
2. For each foreign key, choose the shared helper matching the relationship's cardinality, nullability, and delete behavior.
3. Export each schema module from the schema index. Define relations needed by relational queries.
4. Preserve each table's ID brand across application boundaries. Use `IdBranded("table-name")` for the schema and `IdBranded<"table-name">` for the type.
