# ISO 27001 Remediation Evidence Checklist

## Scope

- System: LaundryFlow backend API
- Environment: Production and staging
- Date: ********\_\_********
- Owner: ********\_\_********

## A. Secrets Management

- [ ] No real secrets committed in repository templates (for example, .env.example)
- [ ] JWT secret is 32+ chars and not a placeholder in production
- [ ] Payment gateway credentials are stored in deployment secret manager
- [ ] Secret rotation cadence documented (at least quarterly)
- [ ] Last rotation date recorded: ********\_\_********

## B. Access Control

- [ ] Protected API routes require JWT authentication
- [ ] Privileged routes enforce role checks (ADMIN/OPERATOR)
- [ ] Metrics endpoints are access controlled
- [ ] Access review performed for operators/admins
- [ ] Access review date recorded: ********\_\_********

## C. Monitoring and Logging

- [ ] Structured logs enabled in production
- [ ] Error logs retained and protected from tampering
- [ ] Security-relevant events are monitored (auth failures, payment failures)
- [ ] Alert thresholds reviewed and approved
- [ ] On-call escalation contact defined

## D. Backup and Recovery

- [ ] Automated backup job configured (daily minimum)
- [ ] Backup retention policy applied (30+ days)
- [ ] Backup restore test completed in last 90 days
- [ ] Restore test evidence linked: ********\_\_********

## E. Pre-Launch Validation Evidence

- [ ] Environment validation script passes in target environment
- [ ] Build passes from clean workspace
- [ ] Authenticated smoke test passes (auth, orders, payments, operators)
- [ ] Health endpoint and protected metrics validated

## Sign-off

- Engineering lead: ********\_\_******** Date: ****\_\_****
- Security reviewer: ********\_******** Date: ****\_\_****
- Operations reviewer: ******\_\_\_****** Date: ****\_\_****
