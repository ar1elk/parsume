---
name: API Security Audit - March 2026
description: Comprehensive audit findings for Cheetah-Res API including race condition in PlanGuard, missing multer mime filter, unbounded resume text, and cost analysis per tier
type: project
---

Audit completed 2026-03-13 on branch api/feature/resume-parsing.

**Critical:** Race condition in PlanGuard -- checkQuota() and logUsage() are non-atomic, allowing concurrent requests to bypass the 10-request free tier cap. Needs atomic Postgres stored procedure.

**High:** Usage logged in guard BEFORE Claude call -- failed requests still consume quota. Need to log on success only. Missing mime-type fileFilter in multer config lets arbitrary files into memory before DocumentService rejects them.

**Medium:** No cap on extracted resume text length sent to Claude (unbounded input tokens). Throttle is IP-based not user-based. GlobalExceptionFilter leaks raw error messages for non-HttpException errors. No tier pricing in codebase to verify profitability.

**Cost analysis:** claude-haiku-4-5 at $1/MTok in, $5/MTok out. Typical request ~$0.005-0.012, worst case ~$0.024 (4096 output tokens). Free tier (10 lifetime) max cost $0.24/user -- acceptable CAC. Pro (500/mo) max $12/mo, Enterprise (5000/mo) max $120/mo.

**Why:** These findings represent real money-loss and security risks that need to be addressed before production launch.

**How to apply:** When reviewing changes to plan/auth/guard code, verify the race condition fix is in place. When reviewing Claude call paths, verify text length caps exist.
