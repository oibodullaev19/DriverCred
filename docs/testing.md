# Testing

All tests were run manually on an iPhone with Expo Go, against the live Firebase project.

## Sprint 1
| Test | Expected result | Result |
|---|---|---|
| Create account with a password under 15 characters | Error: at least 15 characters | Pass |
| Create account with mismatched passwords | Error: passwords do not match | Pass |
| Log in before verifying email | "Email Not Verified" | Pass |
| Log in with a verified account | Driver or Employer dashboard opens | Pass |
| Forgot Password with any email | "Reset Email Sent" (same message for unknown emails) | Pass |
| Log out | Returns to Log In | Pass |

## Sprint 2
| Test | Expected result | Result |
|---|---|---|
| Save My Profile without a CDL class | "Missing Information" | Pass |
| Save My Profile with valid data | "Profile Saved"; data reloads next time | Pass |
| Save a job with empty fields | "Missing Information" | Pass |
| Start Date 13/2021 | "Check Dates" | Pass |
| Job that ended more than 5 years ago | "Too Old" with the cutoff month | Pass |
| Save a current job | "Job Saved"; shows "Present" in the list | Pass |
| Jobs list order | Newest first | Pass |
| Edit and delete a job | Delete asks for confirmation; Cancel keeps the job | Pass |
| Add CDL school | Listed under CDL Training | Pass |
| Firestore rules | A driver can only write their own profile and jobs | Pass |
