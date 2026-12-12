# UAT fixes (December 2026)

Branch: `fix/uat-round-1`. Executers leave the changes uncommitted; the user commits after reviewing each one.

| #   | Ticket                                     | From UAT                     | Status                               |
| --- | ------------------------------------------ | ---------------------------- | ------------------------------------ |
| 01  | Video watermark readable on light and dark | V-17                         | committed 7d8324f                    |
| 02  | Refused sign-ins list                      | A-05                         | committed fc55a2d                    |
| 03  | Member App switch read fresh (not cached)  | A-04, first M-07             | ready                                |
| 04  | Saves update the screen at once            | V-01, V-02, M-08             | ready                                |
| 05  | Coming Soon keeps price and figures        | A-19                         | ready (spec change)                  |
| 06  | Emptied Topic can be deleted               | C-10                         | ready                                |
| 07  | Re-added Target Exam saves the form's date | M-13                         | ready                                |
| 08  | Give/Remove Course asks for a reason       | V-11                         | ready (spec change)                  |
| 09  | Admin addresses use the real domain        | A-17, A-26, A-36             | ready                                |
| 10  | Small display fixes                        | W-09, A-18, W-26, M-07, A-34 | ready                                |
| 11  | Video service refusals diagnosable         | V-07                         | ready                                |
| 12  | Functions in Singapore                     | slowness                     | waiting: confirm the Supabase region |

**Not a ticket yet:**

- W-05: the Bundle price on Home (whole set ₱3,499 vs cheapest ₱1,200), waiting on the client's decision
- V-07's real cause: read the logs after 11 ships

**Run order** (one session at a time, because 05, 06 and 08 all edit `src/services/admin.schema.ts`): 03 → 04 → 11 → 07 → 05 → 06 → 08 → 09 → 10 → 12.
