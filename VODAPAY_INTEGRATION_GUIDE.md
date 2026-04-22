# VodaPay Integration Guide

## Onboarding

- Register for a VodaPay developer workspace: https://developer.vodapay.vodacom.co.za/workspaceapply
- Provide tester emails and device info for sandbox access.
- Receive your Merchant-ID, Client-ID, and key pair from VodaPay.

## Backend Integration

- API endpoints:
  - `POST /api/vodapay/initiate` — Initiate a payment (requires orderId, amount)
  - `POST /api/vodapay/confirm` — Confirm payment (webhook/callback)
- Configure your credentials and keys in environment variables (see VodaPay docs).

## Frontend Integration

- Use the page at `/vodapay/payment` to initiate a payment and redirect users to VodaPay for payment completion.
- After payment, handle confirmation via webhook or user redirect.

## Testing

- Use the VodaPay Sandbox App for all test transactions.
- For OTP in sandbox, use `88888`.
- Email miniprogramsupport@vodacom.co.za to top up your sandbox wallet.

## References

- [VodaPay Integration Steps](https://developer.vodapay.vodacom.co.za/self-service/docs/Integration%20Steps/integrationSteps)
- [VodaPay Payment API Docs](https://docs.vodapaygateway.vodacom.co.za/)
