-- Initial administrator; change this development password before exposing the API.
INSERT INTO "users" ("id", "username", "password_hash", "role", "created_at", "updated_at")
VALUES ('a0111111-1111-4111-8111-111111111111', 'admin', '$2b$12$RFmzvQx1/OZO010xVSqLIu1Fhs3..B4wVHSXXssRa2F9JAEusdCQa', 'ADMIN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
