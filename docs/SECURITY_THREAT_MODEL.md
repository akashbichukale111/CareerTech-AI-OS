# Security Threat Model (STRIDE)

| Threat (STRIDE) | Attack Surface | Impact | Existing Control (`IMPLEMENTED`) | Residual Risk | Recommended Mitigation (`PROPOSED`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Spoofing** | Auth / OTP / JWT | Account takeover | bcrypt passwords, HMAC-SHA256 OTPs (5 attempts, 10m expiry), HS256 JWT + HttpOnly cookies | Low-Medium if weak `JWT_SECRET_KEY` | Enforce KMS-managed 256-bit `JWT_SECRET_KEY` & `SESSION_COOKIE_SECURE=true` |
| **Tampering** | File uploads & CSV | RCE / formula injection | Extension allowlist, size limit (`10 MB`), CSV `=,+,-,@` prefix escaping | Low | Add malware/antivirus scanning on Yotta S3 upload pipeline |
| **Repudiation** | B2B Admin & Review actions | Unaudited changes | `audit_logs`, `inst_audit_events`, `ew_audit_events`, `inc_audit_events` | Low | Ship immutable audit logs to centralized SIEM/Loki |
| **Info Disclosure** | Multi-tenant B2B APIs & PDFs | Cross-tenant data leak | `_require_membership` (`403`), `MIN_GROUP_SIZE=3` suppression, outplacement hidden from managers | Low | Run periodic automated BOLA/IDOR penetration tests |
| **Denial of Service** | Public & AI endpoints | Resource exhaustion | `RateLimitMiddleware` (120 req/min; atomic Redis Lua + in-memory fallback) | Medium without Redis | Provision managed Redis on Yotta + WAF/CDN rate limits |
| **Elevation of Privilege** | RBAC & AI Copilot | Unauthorized approval | Backend role checks (`REVIEWER_ROLES`, `HR_ROLES`), `INJECTION_PATTERNS`, tool allowlists | Low | Add human-in-the-loop approval alerts & output content filtering |
