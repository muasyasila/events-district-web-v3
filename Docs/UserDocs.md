# User Documentation

> This is the user guide for visitors, customers, and administrators. The language is kept simple so the system is easy to understand even if you are new to websites or booking tools.

---

## 1. End-User Manual (Regular Visitors)

### 1.1 Getting Started

When you open the website, you will see the main homepage with:

- hero banner
- service categories
- event showcase
- blog/news updates
- contact section
- quote buttons

To use the site as a customer:

1. Pick a service or event type.
2. Choose a quote tool such as wedding, birthday, graduation, or picnic.
3. Adjust guest count and package details.
4. Save or send the quote.
5. Receive the quote by email.
6. Follow the private link to view or revisit the saved quote.

### 1.2 How to create an account or sign in

This website does not require a normal customer account for most visitors. Most public actions work without a login.

For admin-only areas, staff must sign in separately. Regular visitors do not need an account to request a custom quote, save a quote, or subscribe to the newsletter.

### 1.3 Feature-by-feature guide

#### Homepage

The homepage is the main welcome page. It explains the business and shows the services it offers.

Common things you can do here:

- browse service options
- read about the brand
- see event portfolio work
- click a quote button
- contact the business
- read recent blog content

#### Services page

This page lists the event service categories. It helps a customer understand what the company offers.

Typical use:

- browse weddings, birthdays, graduations, corporate events, picnics, and social gatherings
- choose a service that matches your event
- click to move into a quote flow or contact workflow

#### Quote flow

This is one of the most important parts of the site.

The quote engine lets a customer:

- choose an event type
- set guest count
- pick package level or build-your-own items
- add or remove items
- see the total price update live
- save the quote
- email the quote to themselves

A saved quote gets a private link. The link is like a personal access key that lets the customer revisit the quote later.

#### Build Your Own quote

This feature lets visitors create a custom combination of event items rather than selecting a single package.

It works like this:

- choose event items from categories
- add quantities
- see pricing update live
- choose a service or package path
- save the final quote

#### Saved quote page

After a quote is saved, the customer receives a private link like:

```text
/quote/build/<token>
```

This page shows:

- customer name
- event details
- saved items
- price
- expiry date
- contact info

The quote expires after a set number of days if it is not renewed or reactivated.

#### Consultation request form

Users can ask for a consultation or ask a question.

This is used when someone wants to:

- talk to the business
- ask about custom event planning
- request a personalized quote
- explain their event idea

The system validates the email and sends a confirmation message.

#### Newsletter signup

Visitors can subscribe for updates, inspiration, and event planning tips.

After signup:

- the customer receives a welcome email
- the admin team gets a notification
- the email is stored in the newsletter list

#### Contact page

This is the direct contact area. Visitors can send a message to the team for:

- event planning questions
- enquiry about packages
- custom event requests

---

## 2. Administrator Manual (System Managers)

### 2.1 Admin access & roles

The admin panel is for internal staff. The real permission check uses the active role in the `admin_roles` database table and the server-side admin guard. A login-page label or hidden button is not a security boundary.

The available roles are:

| Role   | Access                                                                                                                              |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| Owner  | Full access, including staff invitations, role changes, activation/deactivation, and removal. Only the Owner can manage staff.      |
| Admin  | Operational access, settings, live prices, catalog, blog, bookings, newsletter, and audit history. Cannot manage staff roles.       |
| Editor | Services, blog, bookings, and newsletter workflows. Cannot change live prices or settings. Ask an Owner or Admin for price changes. |
| Viewer | Read-only access. Database rules block Viewer writes even if a write request is sent manually.                                      |

`admin@eventsdistrict.co.ke` is the break-glass Owner account. `qa-admin@eventsdistrict.co.ke` is never allowed to become Owner.

Admin users are expected to:

- sign in with their approved account
- access the dashboard
- manage business content and system records

### 2.2 Staff and role management

Owners open **Admin > Users** to:

- view staff accounts, roles, active status, invitation state, and last sign-in
- invite a staff member by email
- assign Admin, Editor, or Viewer access
- change a staff member's role
- activate or deactivate an account
- remove a staff account
- review sensitive activity history

The current Users screen does not expose password-reset or session-revocation buttons. Use the Supabase Auth dashboard for those emergency operations until a dedicated, audited workflow is added.

The system prevents the last active Owner from being removed, deactivated, or demoted. The Owner cannot deactivate their own account, and the break-glass Owner cannot be removed.

Admins can view the staff directory and audit history but cannot change staff access. Editors and Viewers can see the directory according to their database permissions but do not receive staff-management controls.

### 2.3 Pricing and settings permissions

Only Owners and Admins may change live item prices, package prices, package quantities that affect pricing, or business settings. Editors can manage approved operational content but must request price changes from an Owner or Admin. Viewers cannot write any admin-managed record.

These restrictions are enforced in PostgreSQL triggers and policies, not only in the interface.

### 2.4 Admin dashboard overview

The admin dashboard is the main control center. It groups the business into tabs such as:

- quotes
- expired quotes
- custom requests
- consultations
- quote requests

This lets staff quickly see active customer interest and follow up on leads.

### 2.5 Managing quotes

From the dashboard, an admin can:

- see saved quote records
- filter by status
- search by customer name, email, or token
- inspect customer contact information
- check quote totals
- see whether a quote is expired or active
- reactivate or update a quote if needed

The system uses an expiry rule based on time. A quote may say it is active in the raw data, but if its expiry date has passed, the app treats it as expired.

### 2.6 Managing custom quote requests

Custom quote requests come from visitors who want a tailored service estimate. Staff can:

- review customer information
- see event details
- view budget range and guest count
- decide whether to follow up
- change request status in the admin system

### 2.7 Managing consultation requests

Consultation requests are often from people who want to talk to the team.

Staff can review:

- name
- email
- phone
- event type
- tier or service type
- message
- source of the request

This helps the business understand where the lead came from.

### 2.8 Managing newsletter campaigns

The newsletter module allows staff to:

- create or schedule campaigns
- add recipients
- send messages
- watch delivery status
- track open behavior with a pixel
- handle unsubscribes correctly

This system uses a queue so it can send email batches without timing out the site.

### 2.9 Managing settings and business configuration

The settings screen is used for business rules like:

- table size
- max guests
- quote validity days
- guest increment

These values affect quote pricing and validity logic.

### 2.10 Managing services, categories, items, and packages

Admins can manage the building blocks of the product catalog:

- services
- categories
- items
- packages

This affects what visitors can quote and what the public site shows.

For wedding packages, open **Admin > Packages > Manage Items**, select the Theater or Restaurant setup, then choose **Edit** beside an included item. The item row shows its current quantity mode: **Auto** follows the item's quantity rule, while **Fixed quantity** uses the package's saved quantity and does not scale with guest count. For items with a scalable rule, choose **Manual Override** to use the package quantity you enter, or **Use Item Rule** to return to rule-based quantity calculation. The Manual Override badge appears on the item row after saving that mode. This setting applies only to that item in that package and setup.

Changing the number alone does not enable Manual Override; select the mode explicitly before saving. Items with the **Fixed** quantity rule do not show an override option: edit their fixed package quantity directly. For a scalable item, the override badge appears only when **Manual Override** is selected and saved. The package preview lets you enter a guest count and see resolved quantities, calculation reasons, line totals, and Theater/Restaurant totals. It also flags missing, inactive, or duplicate package-item records. When editing an item used in packages, the item editor previews the affected package totals at 100 guests before you save. The package PDF can be downloaded for all packages or for the currently selected package/setup and guest count.

On the wedding quote page, choose **Customize this package** on a tier to start Build Your Own with that package's items and setup already loaded. You can remove included items or add catalog items, and the total updates as the guest count changes. Package quantities and package-specific overrides are retained. Choose **Build Your Own Package** to start with an empty build instead.

In Build Your Own and package breakdowns, categories appear in the numbered order configured under **Admin > Categories**. Items are sorted automatically by normalized name within their category. Equivalent names (ignoring tier prefixes, punctuation, letter case, and accents) stay in the same relative order across packages; admins do not need to enter item position numbers.

In **Admin > Packages**, new packages start as drafts. Use **Save & Manage Items** to create a package and immediately add its catalog items. Add items with the inline package quantity field. Use **Copy [Theater/Restaurant] items to [other setup]** to add only missing items to the other setup; items already there and their quantities are not changed. Review the preview and warnings before activating a package. A Wedding tier can only be assigned to one active package at a time.

When adding an item, **Quantity in package** is the quantity saved for that package and setup. Fixed items use it exactly. Scalable items normally calculate their final quantity from the guest count and item rule; the saved package quantity is used when automatic calculation is disabled, capacity is missing, or a package-specific Manual Override is active.

In **Admin > Items**, the form explains the item's price unit and quantity rule together. The pricing preview describes how the item is priced. When an item is used in packages, the form shows before-and-after package totals at 100 guests and warns if the item is used in multiple package/setup combinations or its quantity rule/capacity is changing. Catalog changes are recorded by the system's database audit log.

### 2.11 Monitoring system health

Staff can check:

- active leads
- pending reminders
- expired quotes
- failed emails
- delivery logs
- campaign stats

---

## 3. Troubleshooting & FAQs

### 3.1 “My quote will not save”

Possible reasons:

- required data is missing
- email is invalid
- guest count is empty
- the form submission failed

What to do:

1. Check that all required fields are filled.
2. Confirm the email format is correct.
3. Refresh the page and try again.
4. Check the server logs or admin dashboard if available.

### 3.2 “I did not receive my quote email”

Possible reasons:

- email address was invalid
- email sending failed temporarily
- Resend is not configured
- the quote route encountered an error

What to do:

1. Verify the email address is correct.
2. Check spam or junk folders.
3. Check whether the quote was saved successfully in the site flow.
4. Confirm the application has a valid Resend API key in the server environment.

### 3.3 “The quote says it expired too early”

This can happen when the system uses an expiry timestamp that has passed. The correct behavior is that the quote is considered expired when the `expires_at` date is in the past.

### 3.4 “I clicked unsubscribe and it did not work”

This usually means:

- the unsubscribe link is incomplete
- the email token is invalid
- the email address in the link does not match the subscription record

The system signs unsubscribe links to reduce abuse and to ensure only the original recipient can unsubscribe.

### 3.5 “I cannot access the admin page”

Possible reasons:

- no logged-in session
- missing admin permission
- invalid Bearer token on a privileged route

What to do:

1. log in again
2. confirm your account has admin rights
3. check with the system owner if the account needs access

### 3.6 “The newsletter is not sending”

Possible reasons:

- CRON route is not running
- secret is missing or wrong
- no active subscribers exist
- the email queue is stuck

What to do:

1. confirm the cron job is hitting the correct route
2. verify `CRON_SECRET`
3. confirm the campaign queue is getting populated
4. check queue processing logs

### 3.7 “The site looks different on mobile”

This site is responsive. The layout is built to adapt to phone, tablet, and desktop screens.

If it looks wrong:

- refresh the page
- clear cache and reload
- make sure the browser is up to date

### 3.8 “I do not know where to start”

A simple path is:

1. Go to the homepage.
2. Select the service you need.
3. Use the quote tool.
4. Save and review the final quote.
5. Contact the team if you need a custom plan.

---

## 4. Simple Glossary

### API

A backend endpoint or route that accepts a request and returns data.

### Database

A safe storage place for information like quotes, users, settings, and campaigns.

### RLS

Row Level Security. This is the database rule system that decides who can see or change data.

### Environment variable

A secret or config value stored outside the code, such as a Supabase URL or API key.

### Token

A generated ID string used to identify a quote or an unsubscribe link.

### Queue

A waiting line of emails that are scheduled to be sent later.

### Cron job

A scheduled tool that calls a route automatically to do background work.

---

## 5. Final Summary

This website is designed for real customers and real event planning staff. It helps customers estimate event costs, save quotes, request consultations, and subscribe to updates. It helps staff manage leads, settings, contents, campaigns, and operations. The system is simple to use from the front-end, but behind the scenes it is powered by a secure database, scheduled email queue, and business logic built for event operations.

If you are a visitor, start with the quote flow and contact pages.
If you are an admin, start with the dashboard and settings.
If you are a developer, start with the Supabase client, email sender, and quote processing files.
