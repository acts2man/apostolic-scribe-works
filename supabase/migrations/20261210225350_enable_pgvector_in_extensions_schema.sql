-- Match the source project: pgvector lives in the `extensions` schema there, and the
-- source's embedding columns are typed as extensions.vector(768). Installing it
-- anywhere else would make the schema restore fail to resolve that type.
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;
