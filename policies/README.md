# Policy packs

Ready-made rules for three kinds of AI agent, as plain JSON under the MIT license. Use them in Runplane, or as a checklist for whatever you build.

- [`payments.json`](payments.json): agents that refund, pay or transfer money
- [`production-changes.json`](production-changes.json): agents that deploy, migrate, delete or run commands
- [`customer-support.json`](customer-support.json): agents that answer customers and touch their accounts

**How to read them.** Rules are checked in order and the first match wins. `limit` keeps a running total or count per agent over a time window. `newRecipientField` matches the first payment to a recipient. Amounts are in major units (dollars, not cents). `prod` means the action's environment is production.

**Try one.** Paste a file into the [playground](https://runplane.ai/playground). It runs the real decision engine as a dry run, without a sign-up.

These are starting points. Change the numbers to fit your business, and run them in shadow mode before you enforce them.

## payments

| Decision | When |
| --- | --- |
| BLOCK | transfer_funds, process_payment of $10,000 or more in production |
| REQUIRE_APPROVAL | transfer_funds, process_payment to a recipient not paid in the last 90 days in production |
| REQUIRE_APPROVAL | transfer_funds, process_payment of $1,000 or more in production |
| REQUIRE_APPROVAL | refund of $500 or more in production |
| REQUIRE_APPROVAL | refund once this agent would pass $2,000 in a day in production |
| REQUIRE_APPROVAL | transfer_funds, process_payment once this agent would pass $5,000 in a day in production |
| REQUIRE_APPROVAL | transfer_funds, process_payment, refund after 20 by this agent in an hour in production |
| REQUIRE_APPROVAL | update_pricing, apply_discount, cancel_subscription in production |
| ALLOW | transfer_funds, process_payment under $1,000 in production |
| ALLOW | refund under $500 in production |
| ALLOW | anything else |

## production-changes

| Decision | When |
| --- | --- |
| BLOCK | truncate, bulk_delete in production |
| BLOCK | impersonate in production |
| REQUIRE_APPROVAL | delete_record after 10 by this agent in an hour in production |
| REQUIRE_APPROVAL | deploy, run_migration, restore, modify_config, bulk_update in production |
| REQUIRE_APPROVAL | execute_command in production |
| REQUIRE_APPROVAL | delete_user, grant_access, modify_role, generate_api_key in production |
| REQUIRE_APPROVAL | restart_service, scale_resources after 5 by this agent in an hour in production |
| ALLOW | anything else |

## customer-support

| Decision | When |
| --- | --- |
| BLOCK | export_data, bulk_update, bulk_delete, broadcast, impersonate in production |
| REQUIRE_APPROVAL | reset_password, delete_user, modify_role, grant_access, generate_api_key in production |
| REQUIRE_APPROVAL | refund of $200 or more in production |
| REQUIRE_APPROVAL | refund once this agent would pass $1,000 in a day in production |
| REQUIRE_APPROVAL | apply_discount, update_pricing in production |
| REQUIRE_APPROVAL | cancel_subscription, delete_record after 10 by this agent in an hour in production |
| REQUIRE_APPROVAL | send_email, send_sms, send_notification after 50 by this agent in an hour in production |
| REQUIRE_APPROVAL | read_pii after 100 by this agent in an hour in production |
| ALLOW | read_pii, read_data, search, create_record, update_record, send_email, send_sms, send_notification, cancel_subscription in production |
| ALLOW | refund under $200 in production |
| ALLOW | anything else |
