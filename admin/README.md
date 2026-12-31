# Canal Watch Administration Centre – initial release
Upload the entire admin folder to the root of the existing GitHub Pages repository. No existing files need replacing. The Supabase redirect URL must be https://raylancashire.github.io/queens-park-canal-map/admin/ and the canal_watch_admins table must contain your active user ID. Disable public signups in Supabase if not already disabled: existing incident policies permit any authenticated user to modify incidents. Do not change existing redirect URLs. Sign in using an existing authorised account. Test sign-out and an unauthorised account (only if safe to create one; existing incident permissions are broad). Sign-in uses email and password, with no registration form. Disable public signups server-side. Existing magic-link users can set their first password using Forgotten your password? on the admin page. Recovery emails remain subject to email rate limits. Choose a unique password of at least 12 characters.

Reports load the existing ../freshwater.csv after sign-in. This is a public static CSV; the dashboard access check is a UI gate, not a means of making public data or JavaScript private. Future private tables and operations must have server-enforced RLS. No database writes are performed. Select all sites or one site, generate, print/save PDF using browser print dialog, or export selected measurement rows as CSV. Review all output before submission. No automatic submission. Inventory and archive are not implemented. Units and coliform interpretation must be verified against the actual kit and data collection method. No date-range filter or charts in this initial release. Same-timestamp comparisons are suppressed; source records are not deduplicated. Unrecognised values are preserved but excluded from summaries. Source dates are parsed using FreshWater Watch US month/day format; report preview, print/PDF and CSV export display UK DD/MM/YYYY dates. Original CSV and chronological sort keys are unchanged. Unrecognised dates are retained as supplied. No live authentication or browser testing performed.


Dissolved oxygen reports include paired water temperature and calculated oxygen saturation, a separate site summary row with mean and latest saturation, and a numeric percentage column in CSV export. Uses the existing Canal Watch reference table with linear interpolation; missing or out-of-range inputs (DO outside 0–8 mg/L or temperature outside 2–30°C) are excluded. No pressure correction. Saturation direction is descriptive.

The dissolved oxygen detail section now repeats the saturation summary (valid count, mean, latest and direction). The report script URL is versioned to avoid stale cached copies.


### Compact empty categories (2 December 2026)
Categories with no recorded values show a short message instead of a history table. Unrecognised non-empty values remain visible for review. Zero is a valid result where supported by the existing parameter parser. Oxygen saturation without valid paired measurements shows a short availability message. CSV export is unchanged.

### PDF and print pagination
Use Save PDF / Print after generating a report. On macOS choose PDF > Save as PDF in the print dialog, then open the saved PDF in Preview to print. A4 portrait is requested by CSS; confirm paper size and orientation in the dialog. Each site starts on a new page after the report introduction. Measurement sections stay together where they fit; oversized sections may span pages, with repeated table headers and unsplit rows where supported. Page numbering uses CSS page margin boxes where supported; otherwise enable browser print headers/footers if needed. PDF creation uses the browser print engine, not a separate PDF library.

### Direct PDF download and printing
Generate the report, then choose Download PDF or Print PDF. Both use the same A4 portrait PDF definition, generated locally in the browser using pinned pdfmake and its fonts from jsDelivr. Short measurement sections (up to ten table rows) are kept together; longer sections can span pages with repeated headers and intact rows. Each site starts on a new page. The browser print viewer may require pop-ups to be allowed. If the CDN is unavailable, PDF generation reports an error; the HTML report and CSV remain available.

### Portrait layout update
Direct PDF download and printing now use A4 portrait, with adjusted table column widths. Browser print CSS also requests portrait. Existing pagination rules are unchanged.

### Overall summary page
The report now opens with a pooled summary of selected records, including site count, recorded date range and valid counts and means/median bands (including calculated oxygen saturation). Pooled results are record-weighted, not site-weighted. No cross-site direction is calculated. Existing individual site summaries and histories remain intact and start on fresh pages in PDF and browser print.

## PDF preview update
Generate report, then select **View PDF**. The PDF opens in a new tab; use the browser PDF viewer to print or save it. Allow pop-ups if blocked. The existing portrait layout and summary-first pagination are unchanged. This replaces the separate Print PDF and Download PDF buttons.

### Portrait PDF refresh
The PDF generator explicitly uses A4 portrait; the browser print stylesheet also specifies A4 portrait. Updated asset URLs force a fresh load of both files. View PDF remains the combined preview, download and print entry point.

### Summary and selection update
A4 portrait PDF overview precedes a forced page break for the first site; later sites also start on new pages. Site labels use the public map’s prefix removal, whitespace normalisation and alphabetical display order. Counts reflect selected CSV records; date filtering was not available in that version. Generate is disabled after success until the site changes; PDF and CSV remain available.

### Site summary overview
A site summary table follows the overall report summary in the preview and PDF, listing selected sites in public-map order with sample counts and first/latest recorded sample dates. Detailed site reports still begin on new pages. The overview may span pages if necessary.

## Report recipients and branding
Environment Agency is the default. Select Other agency or organisation and enter a non-blank name to enable generation. Changing the recipient invalidates the preview and PDF until regenerated. The report heading and PDF footer use urbanwise. London and Queen’s Park Trust · Canal Watch. CSV remains a data export. Browser print footer support varies.

## Single-site layout
Single-site reports flow directly after the Site Summary without a forced page break, in both PDF and browser print. Multi-site reports retain fresh-page site starts. Report for and Sampling site share the first row on desktop and stack on narrow screens; the custom recipient and actions follow. PDF Higher/Lower labels use plain text to avoid unsupported arrow glyphs.

### Measurement pagination and report attribution
PDF measurement sections use pdfmake layout positions to request a fresh page when a section spans pages and begins below the page top. Sections longer than a page can continue with repeated table headings. The report attribution uses “by” instead of the first vertical separator; footer unchanged.

## Optional report charts (2 December 2026)

The Chart Options fieldset offers sample-record counts, latest valid dated site comparisons, and individual site histories. Select measurement types individually or use Select all / Clear. All three chart categories default to on. Nitrate, phosphate, dissolved oxygen and coliform bacteria are selected by default; other measurements are optional. Untick all three chart categories to generate a report without charts. Changing any chart setting requires regenerating the report. The selected sampling site applies to every chart; the original chart release used the full available history (see version 22 for optional date filtering). Charts use inline SVG and appear in the PDF through pdfmake; no new external library is required. Numeric plots show measured values, banded plots use ordered source categories (not numeric midpoints), and coliform plots show negative/positive detection. Oxygen saturation uses the existing calculation and validity limits. Missing or invalid observations are omitted; dated plots use actual calendar spacing and do not interpolate. Latest site comparisons may involve different sampling dates. CSV export is unchanged.

Deploy all seven files together in the existing admin folder.

### Chart lines and placement (version 17)
Historical charts retain sample dots and connect consecutive valid readings on different dates with green lines. Invalid or missing dated measurements break the line; no values are interpolated. Cross-site comparisons retain dots because sites are independent categories. Sample counts follow the Site Summary table. Each latest-results comparison has its own matching table of sites, dates and recorded values, followed by its chart. Historical charts follow the corresponding measurement history table; estimated oxygen saturation belongs to the dissolved oxygen section. PDF charts stay intact and follow the relevant tables, continuing on the next page when necessary. Default chart selections, CSV export and access controls are unchanged.

### CSV export sorting (version 18)
CSV exports group records by normalised sampling site name (A–Z), then by the existing chronological date/time key (oldest first). Records without a recognised date follow dated records within each site. Identical keys retain their original relative order. Export columns, UK date display, site filter, measurements and source CSV are unchanged. Sorting uses a copy of the selected rows, leaving report and chart ordering unchanged.

### Chart detail and enlargement (version 19)
Historical date ticks use DD/MM/YY. Click any chart or its Enlarge chart button to open a responsive modal; close with Close, Escape or the backdrop. The original chart is retained for PDF/print. pH and dissolved oxygen axes show decimal labels (at least one decimal place), with no rounding of plotted readings; hover over a sample dot to see the original recorded value and date. Whole-number source measurements remain whole numbers. pH comparison and history plots show a green indicative freshwater band (6.5–8.5), dashed neutral line at pH 7.0, and the observed minimum and maximum in the caption. The axis normally spans pH 6–9, expanding for observations outside that range. Below 7 is acidic and above 7 is alkaline (neutral at approximately 25°C). Reference: US EPA How's My Waterway, https://mywaterway.epa.gov/ — general guidance, not an Environment Agency regulatory classification. Original chart defaults, placement, CSV sorting, report data and access controls are unchanged.

### Chart controls and date guides (version 20)
Report chart options are collapsed on initial load; expanding or collapsing does not change selections or invalidate reports. Historical charts label actual valid sampling dates, using short grey vertical guides and axis ticks at displayed dates. Labels are spaced to reduce clutter, and the enlarged chart is redrawn at the available viewport width to accommodate more dates. Latest site comparisons display the sampling date under each site name; their horizontal axis remains a measurement scale, not a time axis. PDF and print retain the compact original SVG. Existing defaults and CSV sorting are unchanged.

### Historical chart droplines (version 21)
Light grey vertical droplines extend from the bottom axis to each valid sample point only, behind the green connecting lines and dots. All valid samples receive a dropline, including samples whose dates are not labelled. Date ticks, adaptive label spacing, enlarged view, pH reference guides and horizontal gridlines remain unchanged. Cross-site comparison charts are unchanged. The compact SVG used by PDF/print includes the same droplines.

### Chart axes and reporting period (version 22)
Historical charts draw a continuous left and bottom axis over pale droplines, retaining the green sample lines and dots. Estimated oxygen saturation chart axes and tooltips display at least one decimal place, consistent with the existing one-decimal report and CSV display; calculations and source data are unchanged. This is an estimate, not additional measured precision. All sites and all available dates are the default. The optional From and To dates filter inclusively, individually or together, using existing source date conventions. All dates clears both bounds. Records with unknown or invalid dates remain in unrestricted reports and CSV exports but cannot be included in a date-filtered period; the status shows the excluded count. Reversed date ranges disable report generation. The same selected rows feed summaries, charts, PDF and CSV, with the reporting period displayed in the report. Site selection and measurement chart controls remain optional. Latest comparisons still show the latest valid dated result in the selected period, while histories include all valid dated samples in the period. No changes to the source CSV or authentication.

### Compact report controls (version 23)
The three chart-category checkboxes have been removed: sample counts, latest site comparisons and individual histories are enabled automatically. The optional measurement checkboxes remain, with their existing defaults, and apply to comparison and history charts only. Clear removes measurement charts but retains sample counts. The report includes all records for the selected sites and optional inclusive reporting period; the latest comparison still displays the latest valid dated reading per site, and histories retain all valid dated readings in the period. Recipient, site, date and chart controls have compact widths and wrap on narrow screens; report tables and charts retain their existing layout. Authentication, report data, CSV sorting and PDF generation are unchanged.

### Collapsible reporting period (version 24)
The optional report date range is collapsed by default, matching the chart measurement panel. Expanding or collapsing does not change selected dates or regenerate the report. Leave both bounds blank for all available dates; use All dates to clear the bounds. Existing inclusive date filtering, compact field widths, charts, PDF and CSV behaviour are unchanged.


### Version 25 – Sample coverage and all results
Vertical coverage charts show counts and percentages of all sample records in the selected period, across all known CSV sites (including zero counts), highlighting the current site. Comparison charts now use every valid result, not latest-only. Identical values are grouped with counts and dated tooltips. Historical charts remain dated; site-specific tables and CSV remain site-filtered.

### Version 26 – all-site comparison correction
Cross-site measurement comparisons use all sites in the selected date range, even when the detailed report focuses on one site. Individual history and CSV retain the selected site. Coverage SVG height now follows label length; PDF comparison tables and charts are grouped for page-break handling (sections exceeding a page may split).


### Version 27 — Site Summary sample shares (2 December 2026)

The Site Summary table includes each displayed site’s sample count and percentage of all sample records across all sites in the selected reporting period. The total appears above the table and each individual site heading shows its count, total and share. Selecting one site does not change the denominator; date filters apply to both numerator and denominator. Percentages are rounded to one decimal place, and a zero denominator is shown as unavailable. PDF table widths accommodate the new column. CSV exports are unchanged.

### Version 28 – Selected-site report scope
Measurement comparison tables and charts use only the selected report records, including all valid readings in the selected date range. With one site selected, titles identify selected-site results; with All sites selected, comparisons span all sites. Only the sample coverage chart and percentage denominator retain all-site context. Individual histories, CSV, PDF conversion and authentication are unchanged. This supersedes version 26’s all-site measurement comparison behaviour.

### Version 29 – Single-site report without duplicate comparisons
A single-site report omits the redundant overall measurement summary table and the cross-site measurement comparison sections, retaining the Site Summary, all-site coverage chart with selected site highlighted, and individual site measurement summary and historical tables/charts. All-sites reports retain the comparison sections when multiple sites have records. Date filtering, CSV and PDF conversion remain unchanged.


### Version 30 – single-site report verification
Explicit report scope is recorded on the report element. Single-site reports omit distribution comparisons in the chart renderer and PDF exporter; the coverage chart and dated trends remain. The administration page and PDF footer show version 30. All local asset cache keys have been refreshed.


### Version 31 – dissolved oxygen and temperature overlay
The dated dissolved oxygen and estimated oxygen saturation charts now overlay paired water temperature on a secondary right-hand axis. The primary oxygen or saturation series remains solid green; water temperature is shown as a dashed blue line with blue sample dots and tooltips. This avoids adding extra pages while making the oxygen–temperature relationship easier to interpret. The overlay appears only where dated temperature values are available. Cross-site comparison charts, CSV export, report scope, percentages and date filtering are unchanged.

### Version 32 – Default chart measurements
Nitrate, phosphate and turbidity are the only measurement charts selected by default. All other measurement charts remain available through the optional chart controls. Sample coverage charts remain automatic. Report tables, CSV, site/date filters and oxygen-temperature overlays are unchanged. The page and PDF footer identify version 32.


### Version 33 – Expanded panels activate optional report features
Both optional panels remain collapsed by default. A collapsed date range panel ignores its stored date values (including invalid ranges); all dates for the selected site or sites are included in the report, PDF and CSV. An expanded date panel applies inclusive date bounds as before. A collapsed chart measurements panel disables every chart, including sample coverage; expanding it activates the existing chart options, with nitrate, phosphate and turbidity selected initially. Closing either panel preserves its inputs for reopening. Opening or closing either panel invalidates the generated preview and disables exports until a new report is generated. Report tables and site selection remain unchanged. The page and PDF footer identify version 33.

### Version 34 – Always include sample coverage
Sample records per site charts are always included in the report and PDF, even when the optional chart measurements panel is collapsed. Measurement comparison and historical charts remain conditional on that panel being expanded and the selected measurements. Date filtering remains conditional on the date range panel being expanded. All-site coverage percentages and selected-site highlighting are unchanged.


### Version 35 – PDF running sampling-site header
Continuation pages show the sampling site name in the reserved top margin. Single-site reports repeat the selected site name; all-sites reports use a preliminary PDF layout to identify the starting page of each site and show All sampling sites on overview continuation pages. The first page retains its report title without a running header. The PDF footer shows version 35. All report data, coverage charts, optional panels and CSV export are unchanged.


### Version 36 – report branding
The report attribution and PDF/browser-print footers now use urbanwise. London, with only the UrbanWise word changed to lowercase. Site headers, report data and chart behaviour are unchanged.

### Version 37 – branding correction
Report attribution and PDF/browser-print footers use Urbanwise. London (capital U, lowercase wise). No other report behaviour changes.


### Version 38 – dated PDF filename
PDF metadata title and the Download PDF button use Canal Watch Report DD-MM-YYYY.pdf (without the extension in the metadata title), using the London date when the report was generated. View PDF remains available; browser PDF viewer save names may vary. Existing report content and filters are unchanged.

### Version 39 – report settings retained after PDF preview
Repeated Supabase SIGNED_IN events for the same authorised user revalidate access without clearing the generated report or rebuilding the site selector. Report preferences are saved per authorised account in session storage for reloads in the same tab; explicit sign-out removes those preferences. A full reload restores controls but requires report regeneration. PDF preview and download are unchanged.


### Version 40 – PDF header and footer styling
Running sampling-site headers and PDF footers are right-aligned and black. The PDF footer retains attribution and page numbering but no version number. The browser print footer is also right-aligned and black where page margin boxes are supported. The administration interface retains its visible version identifier. No report data, settings or pagination logic has changed.


### Version 41 – Site header prefix
PDF running headers now start with `Site: `, including the all-sites summary label. Right alignment, black text, first-page behaviour and footer remain unchanged.

### Version 42 – Administration dashboard
Authorised users land on a responsive six-tile dashboard. Water-quality reports opens the existing report generator; returning to the dashboard does not clear generated reports or controls. Public Canal Watch links to the public map. Inventory, data quality, archive and administrators have separate informational sections; no new database tables, permissions, invitations or storage have been implemented. Existing Supabase access checks apply to the whole dashboard. The layout uses existing light green branding.


### Version 43 - Public Canal Watch link
The dashboard tile and header public link now lead to https://www.queensparktrust.org/what-we-do/canal-watch rather than the standalone map. Other functionality is unchanged.

### Version 44 — read-only administrator integration
The Administrators module retrieves accounts using the deployed manage-canal-watch-admins Edge Function with action=list and the signed-in session. The interface checks the role for display; the function must independently verify identity and active super_admin status. No invitations, edits or deactivation controls are enabled yet. Lists are cleared on navigation, sign-out and access changes. Verify with the existing super administrator, then with an ordinary account before enabling invitations. No SQL changes or server secrets are included.

### Version 45 — new-account invitation pilot
Adds an invitation form calling the existing Edge Function action=invite. Only a super administrator with a loaded account list can submit; the server independently enforces access. Explicit confirmation and in-flight lock prevent accidental repeated submission. The existing server implementation supports new Authentication users only; existing users require separate authorisation. Invitations and administrator insertion are not atomic: on failure or uncertain outcome inspect Authentication and canal_watch_admins before retrying. Verify redirect allowlist and email delivery; use a controlled test email first. After accepting the invitation, sign out if necessary and use the existing Forgotten your password? flow to establish a password. Direct invitation password setup, existing-user authorisation, editing, deactivation and ordinary-user tests are not implemented by this release. No changes to SQL or Edge Function.

### Version 46 – Administrator account management
Requires the previously installed public.manage_canal_watch_admin(uuid,text,text,boolean) RPC. The browser invokes it using the signed-in user session; no privileged key or Edge Function changes are needed. Super administrators can edit names, roles and active status. The last active super administrator has protected controls, with the database function enforcing the invariant for application edits. Ordinary administrators do not see the management tile. Deactivation does not delete Authentication accounts or change Survey Scheduler roles. Existing invitations remain new-user only. Test by deactivating and reactivating the test account, attempting sign-in in a separate browser, and verifying reporting. Test last-super-admin rejection using a controlled database test before wider rollout. Existing sessions may retain visible cached content until access is rechecked; database policies remain authoritative.

### Version 47 – Remove and re-authorise administrator records
Run setup-v47.sql in Supabase SQL Editor before deploying the four changed admin files. Existing list/invitation Edge Function and v46 edit RPC are retained. New authenticated RPCs independently check active super_admin access. Removal locks the administrator table using the same lock as v46 editing, refuses self-deletion, and preserves at least one active super administrator. It deletes only the Canal Watch row. Existing-user authorisation matches a confirmed, nonanonymous Auth email exactly (case insensitive), refuses duplicate administrator rows, and sends no invitation. Password reset obtains the selected active administrator's confirmed email via a guarded RPC, then uses standard Auth recovery; the shared login password is affected. No direct email change or global Auth deletion is provided because the login is shared with Survey Scheduler. Do not publish setup-v47.sql to GitHub Pages; it is for SQL Editor. Test using Gardener: deactivate/reactivate, reset, remove, re-authorise with same email and existing password, verify ordinary access and protection. SQL is not live-tested; browser deployment and permission tests are required.

### Version 48 – Account status and intelligent invitations
Run setup-v48.sql after v47 SQL. Two narrowly scoped security-definer RPCs require an active Super Administrator: administrator status (only existing Canal Watch administrator records) and exact email check (status only, not a user directory). The list now shows email, confirmation, invitation and last sign-in timestamps in London time. Existing confirmed accounts are authorised using the v47 RPC; new accounts use the unchanged invitation Edge Function, with an additional preflight check. Existing unconfirmed accounts without a Canal Watch record require manual confirmation troubleshooting; do not create duplicate accounts. Remove administrator access replaces Delete administrator; shared login is retained.
Deploy the separate resend-canal-watch-invite Edge Function from supabase/resend-canal-watch-invite/index.ts using the dashboard. Retain the existing manage-canal-watch-admins function. The new function verifies the caller's JWT and active super administrator permissions, restricts targets to active previously invited unconfirmed Canal Watch administrators, and calls inviteUserByEmail without inserting an administrator record. Actual resend support depends on Auth behaviour; test using a controlled unconfirmed account. A successful API call is not proof of inbox delivery. Do not retry blindly. No secrets or Auth tokens should be published to GitHub. Upload only the four changed admin files. Test normal administrator denial of both RPCs and the resend function, status rendering, existing/new email paths, removal and reinstatement, report regression and last-super-admin protection. Live SQL and Edge deployment are not tested locally.

### Version 49 – Administrator interface clarity
Resend invitation is always visible in Edit administrator, enabled only for an active administrator with an existing Auth login, a recorded invitation and no email confirmation. The explanatory note reflects the saved account status; save changes and reopen Edit to refresh. Email status is labelled and coloured. Account edits, email actions and removal are grouped separately; Created is now Administrator since (Canal Watch administrator record creation date). No SQL or Edge Function changes; version 48 backend remains required. Upload only index.html, admin.js, admin.css and README.md. Existing reporting scripts are unchanged. Live resend delivery and server permission tests remain outstanding.

## Version 50 – Shared report organisations

Run `setup-v50.sql` in the Supabase SQL Editor before deploying the four updated admin files. It creates a separate RLS-protected organisation table, seeds Environment Agency only on first creation, and allows active Canal Watch administrators (including ordinary administrators) to read, add, rename and remove names. No Survey Scheduler or authentication account changes are made. Case-insensitive, whitespace-normalised duplicate names are prevented by a database unique index.

In Water-quality reports, choose Other agency or organisation, enter a name, and tick Save to list to store it when Generate report is clicked. Leaving the box unticked uses the name once. If saving fails, the report is not generated until the issue is resolved or the box is unticked. Manage organisations includes a filter, refresh, inline rename and confirmed removal. The list is shared across devices; refresh it to see edits from another administrator. Previously downloaded reports are unaffected. If the database cannot be reached, custom one-off report recipients remain available. Existing chart, PDF and report rendering scripts are unchanged. Session settings retain the selected recipient when possible.

Live test: add an example organisation, generate a report, refresh and select it; rename it, generate again, remove it, and check on another authorised device. Check duplicate rejection and ordinary administrator permissions, and confirm existing reports/PDFs still work. SQL and browser integration require live verification.


## Version 50.1 – Compact report controls

The organisation, date range and chart measurement panels use consistent widths (up to 760px), borders and 12px gaps. Empty organisation status messages no longer occupy layout space; actual success and error messages remain visible. Replace `index.html`, `admin.css` and `README.md` only. No JavaScript, database, report output or Edge Function changes.

## Version 51 — Test Kit Inventory

Apply `setup-v51.sql` in Supabase first (requires the existing `is_canal_watch_admin()` function), then upload `index.html`, `admin.js`, `admin.css`, `inventory.js` and this README to the existing `admin/` folder. Report version remains 50.1 because reporting code is unchanged. No Edge Function changes.

Both active Canal Watch administrator roles can read, add and edit inventory; anonymous users, unrelated Survey Scheduler users and inactive administrators are denied by RLS. No permanent deletion is exposed: retire equipment or archive stock instead. The database starts empty. Enter a unique reference for each kit and each stock batch. Quantities are manually maintained in their selected unit; remaining quantity cannot exceed the original batch quantity. Create a separate batch for replenishments. Revision checks protect against accidental overwrites by the UI; refresh if a conflict occurs. Purchase cost is in GBP. Low stock is at or below the user-entered threshold; the expiry window is 30 days using UK dates. Dashboard counts exclude archived/retired records. Allocation is free text, not a link to the Survey Scheduler. No stock history, automated deductions, or cross-unit capacity estimates are implemented yet.

Live test: create a test kit and a stock batch, edit each, refresh and check persistence on another device; test duplicate references, invalid quantities, expiry flags, archive/retire and restore. Verify normal administrator access, inactive/anonymous denial, and existing reports and administrator tools. SQL and live authentication must be tested in the target project.

### Inventory v52 – stock movements

Install `setup-v52.sql` in Supabase SQL Editor after v51, then replace `admin/index.html`, `admin/admin.css`, `admin/inventory.js` and this README. No Edge Function or report changes. Refresh the page on all devices; v51 stock quantity edits are intentionally rejected after migration.

- Existing balances become opening entries (no invented historical purchases or usage). New stock records create an opening entry automatically. History is read-only for browser users.
- Use **Record stock movement** or the Movement button on a stock batch. Select usage, receipt, adjustment (enter the new balance) or disposal; select an optional kit and enter quantities per batch in its own unit. Adjustment and disposal require a reason. Blank quantities are ignored. New batches must be registered separately. Receipt increases original and remaining quantity; an upward correction increases original only if needed to maintain the existing quantity constraint.
- Usage and receipt exclude expired batches; expiry on today's UK date is allowed. Batches are sorted earliest expiry first, with unknown dates last; the administrator chooses batches manually. The kit is recorded for reference, not an exclusive stock allocation. No automatic conversion from tablets or mL to tests, and no automatic survey deductions.
- Each submitted group is atomic, locks stock rows in a consistent order, checks revisions, rejects negative balances and duplicate request IDs, and records actor, batch details, movement date and server timestamp. Quantity and unit fields are locked in existing stock records. Archive stock only after appropriate movements have been recorded. History preserves original labels and units. Use a correction movement rather than deleting history.
- Test on a non-production batch: receive 10, use 3, adjust to 5 with reason, dispose 2 with reason; check final 3 and history. Test insufficient stock, expired usage, simultaneous edits, multi-batch rollback, and signed-out/non-admin denial. Verify report generation and administrator management. SQL and live permissions must be tested in Supabase; no migration has been applied by this package.


### Version 52.1 – Sample coverage chart ordering

Sample records per site charts now sort by sample count ascending (lowest to highest, including zero counts), with site name as the alphabetical tie-breaker. Ordering applies across chart groups and to all coverage charts, including the existing PDF export. Counts, percentages, selected-site highlighting and chart appearance are unchanged. No database or inventory changes. Replace index.html, report-charts.js and README.md.

### Version 52.2 – Dual-axis chart legend spacing

Oxygen saturation and dissolved oxygen temperature-overlay legends now measure the first label before positioning the second, with a separate legend row when needed. Chart axes, data, colours and sample coverage ordering remain unchanged. Replace index.html, report-charts.js and README.md. No database changes.

### Version 52.3 – PDF export options and site filenames

When **All sites** is selected, the new **PDF output (optional)** accordion is closed by default: Download PDF creates one combined document. Opening it selects Separate PDF for each site by default; choose Combined and separate PDFs to also include the combined document. Closing it restores the normal combined download and resets the radio selection. A single site selection hides the accordion. The setting is retained in the existing per-user session preferences while open. View combined PDF remains a preview of the combined report in either ZIP mode; Download ZIP produces the selected set of PDF files. Only sites with sample records in the selected date range receive a separate PDF. Individual PDFs use the same standalone site renderer, chart options, all-site coverage context and report date as the generated report, with their own page numbering. Filenames include the sampling site or All Sites and the UK report date; unsafe filename characters are replaced and duplicate ZIP entry names are disambiguated. Export CSV remains one file and uses the unchanged CSV logic. No database, inventory, authentication, report chart or measurement calculation changes.

Replace `admin/index.html`, `admin/admin.js`, `admin/admin.css`, `admin/report-pdf.js`, `admin/README.md`; add `admin/jszip.min.js` (vendored JSZip 3.10.1, MIT) and `admin/JSZip-LICENSE.txt`. No new external CDN dependency. Keep the v52.2 `report-charts.js`, existing `environment-agency-report.js` and inventory files. Deploy together, refresh the browser. Test closed/open/reclosed modes, switching sites, date range and chart settings, PDF ZIP contents, separate PDF page headers and numbering, CSV as a single file, and reporting access on desktop and mobile. ZIP creation occurs in the browser; very large reports may take time and memory. PDF rendering and live deployment must be tested with the real pdfmake library and live data.

### Inventory version 53 – Expiry and replenishment

After v52, run `setup-v53.sql` in Supabase. Upload only `admin/index.html`, `admin/inventory.js`, `admin/admin.css` and this README. Keep all v52.3 report files and existing dependencies. No Edge Function changes. Existing inventory and movements remain unchanged. New optional fields on stock batches: units per replacement pack, target usable balance, replacement pack cost in GBP, HTTPS purchase link, tests per unit and capacity component. Edit existing batches to configure them; no default pack sizes or test conversions are assumed.

The Alerts & replenishment tab shows low/out-of-stock, expired, expiring within 30 days and unknown expiry batches. Replenishment combines active batches with matching manufacturer, product code, measurement and unit; missing product identity stays separate. It excludes expired and undated stock from usable balances, suggests ceil((target − usable)/pack size) with minimum zero, and flags inconsistent/missing settings. Expiring stock is still usable today; review approaching expiry before ordering. No order is submitted. CSV and PDF exports include review notes, supplier and link. Costs are estimates, not live prices. Capacity is optional: specify tests per unit (1 for a quantity already measured in tests) and a component name; interchangeable batches share a component name; required distinct reagents have separate component names. Sum within each component, then take the lowest component total for each measurement. Unknown expiry or unconfigured active batches make that measurement incomplete. Expired batches contribute zero. Complete assessment estimate assumes one test per listed measurement and only known configured components; it cannot detect missing reagent types or equipment. No survey deductions. Existing administrator RLS and quantity movement safeguards are retained.

Live test: configure a dated test batch, target and pack size; check suggested packs, cost and exports; add another matching batch and check pooled balance; test expired, undated and archived batches, conflicting metadata and multi-component capacity. Check v52 stock movements and v52.3 report PDF/ZIP/CSV remain working. SQL and actual browser/PDF exports require live verification.

### Version 53.1 – Salinity report terminology

The report measurement formerly labelled Chloride is displayed as Salinity (ppt), matching the stated kit manual. Report tables, chart labels/selection and PDF rendering use the same measurement definition; CSV exports use the header Salinity (ppt). Source column aliases Salinity (ppt), Salinity, Chloride and Chloride (mg/L) are supported, in that order. The existing metric index and all recorded numeric values are unchanged. A report note explicitly discloses that legacy chloride-labelled source readings are assumed to be ppt, without conversion. Verify that all historical readings are actually salinity in ppt before relying on the new label; genuine chloride mg/L readings must be separated and not pooled with salinity. This update covers the Administration Centre reports only; the main public map/data entry source and inventory free-text records are unchanged. Upload index.html, environment-agency-report.js and README.md to admin/. No SQL or Edge Function changes. Existing v53 inventory and v52.3 PDF export dependencies must remain in place.


### Version 53.2 – Dissolved oxygen and BOD units

Reports now label dissolved oxygen and biochemical oxygen demand in ppm, including the CSV headings and chart/PDF labels derived from the shared measurement definitions. Existing source headings remain supported, with explicit ppm headings preferred. Recorded values and oxygen saturation calculations are unchanged (freshwater ppm is approximately equivalent to mg/L). Saturation remains a percentage; temperature remains °C; salinity remains ppt. The reference-table range is described as 0–8 ppm. This is a report-only update: replace index.html, environment-agency-report.js and README.md. No SQL changes. Keep all existing report and inventory dependencies.

### Version 54 – Read-only Data Quality Review

Upload index.html, admin.js, admin.css, environment-agency-report.js, quality.js (new) and README.md to admin/. No database or Edge Function changes. Keep existing inventory and report PDF/chart libraries. The visible report version number has been removed; internal cache identifiers and README history remain.

Data Quality Review loads the same original ../freshwater.csv as the reports, without the report parser's site/date filtering. Opening the module runs a scan; Run quality checks refreshes the source. Site and severity filters show findings; summary counts follow site, not severity. Records with flags are counted once, findings may overlap. Checks cover missing/invalid/future dates (source US month/day/year or ISO), missing sites and times, invalid time syntax, row field counts, repeated ObjectID, identical content ignoring ObjectID, repeated site/date/time, case/prefix site naming variants, negative concentrations, unrecognised report measurement values, conflicting aliases, usual pH scale, legacy chloride headings, and measurement coverage. Duplicate candidates and unusual pH are review prompts, not proof of error. Missing test results are advisory, not errors, and missing source measurement columns are shown separately. CSV record numbers are logical data rows excluding blank rows and header, not physical file lines. No authoritative site registry, programme-specific expected tests, verified kit ranges, statistical outlier detection, review persistence, coverage schedule or export is implemented yet. No data is modified or excluded. The source's original date convention is preserved; no unit conversion. Both authorised administrator roles can open the module. Leaving the module clears results and invalidates pending requests.

Test on live site: open Data Quality Review, check counts and site/severity filters, rerun, navigate back and verify report generation/CSV/PDF and inventory. JavaScript syntax and synthetic data fixture tests passed; live data and browser interaction not verified.

### Version 54.1 – Quality screening corrections

Replace index.html, quality.js, admin.css and README.md only. No SQL changes. Strict US date / ISO date parsing now accepts combined timestamps with 12-hour AM/PM or 24-hour times, recognises embedded sample time and displays valid dates in UK format. Conflicting explicit and embedded times are flagged. Column matching tolerates case, spacing and punctuation differences and common explicit salinity/chloride headings; legacy chloride headings still require unit verification. Missing source columns remain visible, and coverage advisories count only available source parameters. Click summary counts to filter, use check-type selection and expand grouped findings to see affected rows. Original CSV and reporting parser unchanged. Live salinity heading could not be inspected; an absent or differently named column may still be reported.

### Version 54.2 – Source-aware quality checks and report parsing

Replace index.html, quality.js, environment-agency-report.js and README.md in admin/. No database changes. Keep existing CSS, admin.js, inventory, chart and PDF dependencies. Dates remain US month/day/year or ISO in source and UK in reports; only Sample Time is authoritative. Ignore all automatically generated time suffixes; missing/invalid separate times remain findings. Report chronology uses validated date and normalised separate time. The Secchi Tube turbidity column is authoritative when populated; the secondary Turbidity field is a fallback only. Ignore conflicts between those two fields, preserving threshold qualifiers (e.g. <14) and displaying NTU in measurement headings including CSV. Known nitrate spreadsheet date tokens 01-Feb, 02-May and 05-Oct map to 1-2, 2-5 and 5-10 mg/L for reporting; source values remain unchanged and each occurrence is an advisory. Compare finite nutrient range midpoints against stored nitrate_mid/phosphate_mid when present; do not assume a midpoint for open-ended ranges. Report statistics use bands, not stored midpoint values. Measurement coverage is a separate table with recorded and recognised counts and percentage, scoped by site; no column means not currently collected in this CSV, not an error. Missing individual measurements are not automatically flagged, but records with no recognised measurement fields populated still receive a warning. Existing duplicate and site-name checks remain.

Tested against supplied freshwater(5).csv (64 records, 10 sites): zero critical findings, one warning (ObjectID 53 phosphate 0.1-0.2 vs midpoint 0.035, expected 0.15), 37 nitrate formatting advisories affecting 37 distinct records in total; 27 records without flags. All 64 nitrate bands recognised, 53 turbidity values recognised, ObjectIDs 56 and 60 retain <14 instead of duplicate zero. No salinity column. No original CSV edits or numerical unit conversions. Live browser, chart, PDF and ZIP rendering remain to be verified. Public map and inventory unchanged.

### Version 54.3 — CSV nitrate formatting refinement (8 December 2026)

Known CSV export conversions 01-Feb, 02-May and 05-Oct are interpreted as nitrate ranges 1–2, 2–5 and 5–10 mg/L. They no longer generate per-record advisories when the stored midpoint agrees. Missing midpoint evidence for a converted band generates a warning; mismatched or nonnumeric midpoints and unrecognised measurements retain warnings. An informational note appears in Data Quality Review. No changes to source data, report parsing, inventory, administrator permissions or Supabase. Deploy index.html, quality.js and README.md from this update over v54.2.


### Version 54.4 – Invitation password setup (15 December 2026)

Replace index.html, admin.js, admin.css and README.md only, over v54.3. Keep all existing report, inventory and quality scripts. No SQL or Edge Function changes. Both original invite and resend functions should continue redirecting to https://raylancashire.github.io/queens-park-canal-map/admin/ (allowlisted in Authentication URL Configuration). The Invite user and Reset password templates should retain their standard Supabase ConfirmationURL links. This client-side update supports the standard implicit email callback (#type=invite or recovery with access/refresh tokens), not a custom token_hash or PKCE callback. Do not add tokens to logs or support screenshots.

The invite opens a password form with the authenticated email address, matching passwords, 12-character minimum, show/hide and cancel. Recovery links use the same form. An isolated non-persistent auth client validates the email link session and the user identity, and for invitation mode verifies active Canal Watch permissions both before showing the form and before saving. The link type is a UI routing hint, not a server-side authorisation claim. The password is saved through Supabase Auth for that session only; then the main client adopts the verified session and runs the existing administrator access check. Existing user authorisation does not require a new password. Password changes affect the shared Supabase login (including Survey Scheduler); no volunteer permissions are changed. Link errors do not fall back to a cached session for password changes. Returning to the Administration Centre may restore a pre-existing browser login; sign out of that login if necessary. The callback fragment is removed from the URL; if the page is refreshed or closed before completion, request password recovery for the now-confirmed account. Recovery continues to permit a valid shared-login recovery session even if it has no Canal Watch role; dashboard access is still separately checked.

Validation: JavaScript syntax, unique HTML IDs, and nine mocked session scenarios (invite, recovery, invalid/missing link, wrong identity, inactive account, mismatched passwords, revoked access, provider password error) passed. Not tested against live Supabase or actual email delivery. Deploy, then invite a controlled email address not already registered; open in a private browser, check the displayed email, try mismatched passwords, set a valid password, sign out and sign back in. Also test expired/used links and existing recovery and ordinary administrator permissions. If an invitation was accepted before deployment, use password recovery rather than inviting the confirmed account again.


### Version 54.5 - Administrator summary alignment (17 December 2026)

Replace admin.css, index.html and README.md in admin/ over v54.4. The administrator summary cards align their counts at the bottom of each grid row even when labels wrap. Existing responsive column layout, account calculations, authentication, reporting and inventory are unchanged. The stylesheet cache identifier is refreshed. No SQL, Edge Function or JavaScript updates.

### Version 54.6 - Data Quality dashboard status (17 December 2026)

Replace index.html, admin.css, admin.js, quality.js and README.md in admin/ over v54.5. The Data Quality Review count buttons align their numbers at the bottom of each grid row, preserving existing filters. Its dashboard tile scans the full original freshwater.csv automatically after administrator authorisation and on returning to the dashboard. Opening the review or running its checks also updates the dashboard status using the same unfiltered scan. It displays distinct flagged records and finding severity counts; critical findings use red, warnings amber, and advisory-only findings blue-grey. A successful scan without findings, empty source, checking and unavailable source are distinct states. It does not imply source data is verified or automatically correct anything. Sign-out invalidates pending status requests. Existing check rules, review filters, report parser, authentication, inventory and database are unchanged. Cache identifiers refreshed for changed scripts and CSS.

Live test: sign in, confirm dashboard counts match the full Data Quality Review, select a site or severity and return to the dashboard, confirm all-site counts remain, run checks again, verify sign-out and normal administrator access. Check summary figure alignment on desktop and mobile.

Validation: JavaScript syntax and mocked requests with the real v54.2 report parser passed for clean, warning, critical, advisory-only, empty source, fetch failure, sign-out cancellation, superseded scan and all-site status after site filtering. Live visual and authentication testing remains outstanding.

### Version 55 – Report Archive (17 December 2026)

**Install the database migration first.** In the existing Survey Schedule / Canal Watch Supabase project, open SQL Editor, create a new query, paste the entire supplied `setup-v55-report-archive.sql` and Run. It uses a transaction, creates a new metadata table, private ZIP bucket (20 MiB per file), role-checked RPCs and bucket-scoped restrictive/permissive RLS policies. Existing survey, volunteer, admin, report and inventory tables are untouched. Do not make the new bucket public. No service-role key is needed in the browser. The SQL script is re-runnable for this schema; it refuses to silently change conflicting existing bucket settings.

After SQL succeeds, upload the six supplied files in the package's `admin/` folder into the GitHub repository's existing `admin/` folder over v54.6. Do not upload the SQL file to GitHub Pages. Retain the other existing scripts, including quality.js, inventory.js, report-pdf.js, report-charts.js and jszip.min.js. The existing top-level Public Canal Watch navigation fix is included for both links. If Webador prevents top-level navigation, review its iframe sandbox settings separately. The separate GPS consistency review is not included here.

**Use:** Generate a report as usual, click Save to Report Archive, then open Report Archive. Saving stores the exact combined PDF generated from the displayed report snapshot plus the matching CSV (identical CSV export logic) in one private ZIP. The archive always uses the combined PDF for the selected site(s), even when the optional separate-PDF download setting is open. Existing individual-site and combined PDF downloads remain unchanged. Names/notes may be edited without altering the stored PDF/CSV bytes. Search on name, agency, site, range, dates, administrator and notes; select Active reports, Incomplete saves or, for Super Administrators, Removed reports. View PDF opens the retained PDF; PDF/CSV/ZIP buttons download the corresponding stored file(s). The ZIP contains report.pdf and report.csv; individual downloads use the archive title. Report dates are from the generated report; saved timestamps and creator identity come from Supabase.

**Permissions and recovery:** Active Canal Watch administrators (both roles) may create, view and edit active archive metadata. Only a Super Administrator can remove or restore completed reports. Removal hides rather than destroys records; stored bytes cannot be overwritten or deleted through normal users' Storage API. Incomplete saves are visible only to their creator. If an upload succeeded but finishing failed, choose Finish saving; if the file is missing or no longer needed, choose Discard draft and regenerate. Discarding a draft hides it; it does not permanently delete any uploaded file. Removed and discarded ZIPs still consume the project's Storage quota. If physical cleanup is ever needed, an authorised project owner should review metadata state and remove the relevant object through the Storage dashboard/API (never directly delete storage.objects rows). No automated retention or permanent deletion is enabled. Archived bytes are a snapshot, not an independent validation of the contents provided by an authorised administrator.

**Live checks before relying on the archive:** Sign in as an active admin, generate a small report, save it, sign out and sign back in, view PDF and download CSV/ZIP. Compare PDF/CSV content with the ordinary exports. Rename and add notes; confirm actual stored contents are unchanged. Test search, normal administrator access and Super Administrator remove/restore. Check anon, a volunteer-only account and an inactive administrator cannot list/read/insert/overwrite/delete archive objects or use archive RPCs. Verify an existing scheduler/other-bucket operation is unaffected. Confirm reports, charts, separate-PDF download, quality review, inventory and administrator account management still work. Verify storage bucket privacy and monitor quota.

**Validation:** JavaScript syntax checks and local mocked tests passed using the existing CSV parser and JSZip for matching CSV bytes, retained PDF bytes, one-object upload, failed upload/finalisation, cancelled or unauthorised save, listing, search, CSV retrieval and Super Administrator UI controls. SQL policies and actual PDF rendering/storage/authentication could not be exercised against the live Supabase project here; test the migration and live access before routine use.

## v56 — Automated monthly reports (17 December 2026)

Report Archive now includes Automated monthly reports, backed by a dedicated GitHub Actions workflow and scoped Supabase worker. Default: previous calendar month, all sites, one PDF and matching CSV, Queen's Park Trust, Nitrate / Phosphate / Turbidity charts, day 7. The schedule is disabled until configured and tested. Includes month-on-month and year-on-year descriptive comparisons, site coverage, quality screening and run history. Super Administrators can configure the schedule and queue a new revision; other active administrators have read-only access. See INSTALL-v56.md in the distribution for deployment and limitations. The Survey Scheduler and FreshWater Watch source records are unaffected.

### v56.1 — Monthly report archive filter

Report Archive > Show now includes View monthly reports. It displays active archived automated monthly reports and all retained successful revisions, identified by their database archive links (including reports whose titles were edited). Active reports, Incomplete saves and the Super Administrator's Removed reports view remain unchanged. Search works within every view. Failed and queued monthly runs remain in the separate monthly run history; they are not archived reports. If monthly links cannot load, ordinary archive views still work. Requires the existing v56 setup; no SQL changes or workflow changes.

### v56.2 — Monthly PDF comparison table widths

The automatic monthly PDF now gives the date range a dedicated wide column and keeps its UK-formatted dates together. Parameter names have more room and the three comparison periods share the remaining space evenly. Existing non-monthly table layouts, report archive filter, chart selections, data, header/footer and CSV exports are unchanged. Existing archived files remain immutable: queue the previous month again to produce a revised PDF. No Supabase or GitHub Actions workflow changes are required; the worker loads the new shared PDF renderer at the next run.

### v56.3 — Reporting month and revision in Report Archive

Every archived automated monthly report now shows its reporting month (for example November 2026), revision number, and separate generation date beneath the report name. The exact match is the existing monthly run's archive_id, linked to the archive record's id. The displayed month and revision are taken from that linked run, rather than parsed from the report name, so changes to report titles cannot misclassify a report. Search supports the readable month and revision; the v56.1 monthly-only filter remains available. The original stored PDF/CSV and archive names are unchanged, and manual reports have no artificial monthly designation. No SQL or workflow changes are required.


### v56.4 — Preserve Data Quality Review sampling site

Running quality checks reloads the original CSV and retains the selected sampling site. Counts, findings and measurement coverage continue to reflect that site; the Administration Centre tile still summarises the complete source. If a selected site disappears from the refreshed CSV, the selection is retained as having no current records, rather than silently switching to All sites. Opening the module afresh retains its previous behaviour (All sites); severity and check-type filters still reset when checks are rerun. No change to quality rules, source data, reports or databases.

### v56.5 — GPS location discrepancy checks (24 December 2026)

Data Quality Review now screens the original CSV's x (longitude) and y (latitude), in decimal degrees. The checks cover missing coordinates, invalid numbers or world coordinate ranges, zero/zero placeholders, likely swapped coordinates, locations outside an approximate London screening envelope, shared exact coordinates across differently named sites, uncertain site references, and discrepancies from inferred site references.

The initial review tolerance is 50 metres (a project screening choice, not a survey or regulatory standard). A reference is the recorded point with the most usable same-site records within 50 m, breaking ties by their summed distance. It must have at least three supporting records and a strict majority of usable records. A location more than 50 m away is a warning; a site with conflicting locations but no dominant cluster receives advisories instead. A single usable point cannot establish a reference. A discrepancy within 25 m of another established site is noted for comparison. Missing, invalid, zero/zero and likely swapped points are excluded from reference calculations. The approximate London envelope (longitude -0.65 to 0.4, latitude 51.25 to 51.75) is only a plausibility aid, not a mapped canal corridor or a formal boundary; legitimate additional sites may fall outside it.

Findings show the source record ID, UK sample date/time, recorded coordinates, inferred reference, distance and supporting count as applicable. Map links are external OpenStreetMap links opened only when clicked. All checks are read-only: confirm and correct any error in FreshWater Watch itself. If either x/y source column is missing, GPS screening is explicitly unavailable. The site selector, count cards, severity filters and dashboard behaviour retain v56.4. The existing automated monthly report quality section also receives GPS findings through the shared checker; existing archived reports are not modified. No database or scheduling changes.

Local test on the earlier 64-record CSV: one GPS warning, Paddington Basin ObjectID 56 (01/11/2026), approximately 2,968 m from the inferred reference supported by five of six records. This is a review prompt, not a verified correction or a statement about the current live CSV. Synthetic checks and mocked UI regression tests passed. Confirm in the deployed site.

### v56.6 — FreshWater Watch link in GPS findings

GPS findings now include an Open FreshWater Watch link (https://www.freshwaterwatch.org/) in a new browser tab or window. For discrepancies the other link remains the inferred reference map; for other findings without an inferred reference, the recorded-location map is retained where coordinates are available. Both links use target="_blank" and rel="noopener noreferrer", preserving the Canal Watch review and its selected site. The source link opens the FreshWater Watch website, not a record-specific editor; sign in and locate the sample using the existing record ID/date. No data quality rules, reports, source records or database settings change.

### v56.7 — Direct FreshWater Watch project link

GPS findings now link directly to the Greener Canalside Water Quality Project (https://www.freshwaterwatch.org/pages/greener-canalside-water-quality-project) in a separate tab/window. The link text is Open FreshWater Watch project. Reference maps, quality checks, source data, review filters and sign-in behaviour are unchanged.

### v56.8 — Same-site, same-date duplicate screening

Data Quality Review now groups records by normalised sampling site name and parsed calendar sample date, not by time. Dates use the existing source US month/day/year or ISO date convention and display in UK format. Dates with invalid or missing site/date fields are not grouped (the existing validation findings remain). Different sample times or missing/unrecognised times on the same day are advisory findings, not proof of duplicates. A record sharing a valid sample time with another record at that site on that day retains the existing Same site/date/time warning. Each affected record receives only one of these two findings; the detailed finding lists all same-day record IDs, row numbers and sample times. The Same site/date (all) Check type filter includes both levels, subject to the selected site and severity. Existing identical-content and repeated-ID checks remain independent.

The Open FreshWater Watch project link is also available for same-day findings and opens in a separate tab. No records are removed, excluded or modified. Future automated monthly reports use the same quality checker. The earlier 64-record sample CSV had zero same-site/date findings; synthetic and mocked UI tests verified different and missing times, same-time warnings, equivalent date formats, normalized names, invalid dates, site selection and the GPS link regression.

### v56.9 — Sampling site word cloud (24 December 2026)

Water-quality reports now has a collapsed Sampling site word cloud panel below the report controls. Expand it to see individual words (including numeric site identifiers) from the existing report-normalised site names, grouped case-insensitively. Word size increases linearly with token frequency within the current selection; equal counts have equal sizes. Words wrap responsively and use contrasting colours. Hover, tap/click or keyboard-focus a word to show the occurrence count, number of sample records containing the word, and percentage of selected sample records containing it. Repeated words within one site name count as multiple occurrences but only once in that record's percentage.

The panel uses the same parsed sample records and site/date selection as the report, including the existing behaviour that a collapsed date-range panel means all dates. It updates as filters change, without generating a report, and uses newly loaded CSV data when the Administration Centre is reopened/refreshed. Empty or invalid selections display a message. The word cloud is on-screen only; PDF/CSV generation, automated monthly reports, report archive, quality checks, inventory, admin access and Survey Scheduler are unchanged. No new database objects, external scripts or network requests. Sign-out clears the word cloud.

Install index.html, admin.js, word-cloud.js, word-cloud.css and README.md in admin/ over v56.8; keep all other files. Local syntax and mocked interaction tests passed using the earlier 64-record CSV (Canalside, Activity and Centre each 14 occurrences, 21.9%); duplicate/GPS review regressions passed. A genuine desktop/mobile browser visual check and live site test remain outstanding.

### v57 — Full-page Webador Administration Centre (29 December 2026)

A dedicated embed-layout.js adds an origin-checked, layout-only connection to the Queen's Park Trust Webador page. The iframe follows the natural height of the header and main content, growing and shrinking with sign-in, module changes, accordions, reports and tables. User clicks on administration module tiles or Back scroll the outer page to the beginning of the embedded app. The visible viewport is sent to the iframe so enlarged report chart dialogs remain centered in the currently visible area. The standalone GitHub administration page is unchanged; the bridge only runs when embedded. No application records, sign-in credentials or session information are sent in the messages. Authentication, reports, inventory, archive, data quality and word clouds retain their existing code. Upload the new script and updated index.html/README.md to admin/ and replace the existing Webador embed code with the supplied full-page text. A 1200px iframe with ordinary internal scrolling remains as a fallback if the bridge cannot connect. Check on the published QPT page, including Safari/mobile and PDF opening. Webador editor/preview origins intentionally are not trusted by the child bridge.

### v57.1 — Single wide sample-records chart (30 December 2026)

The Sample records per site chart no longer divides the site list into groups of ten. It uses one ascending series, a common count axis, the existing full-period denominator, one-decimal percentages, and the existing focused-site colour. Logical SVG width grows with the site count; the screen chart uses the available report width and scrolls horizontally within its own panel on narrow screens rather than compressing all labels. The enlarged dialog also retains sufficient chart width. Other measurement charts are unchanged. Newly generated PDF reports use the same combined SVG fitted to the existing portrait-page width; with very many sites the text will necessarily be smaller in the PDF. Existing archived PDFs are not changed. v57 Webador integration remains in place. Upload report-charts.js, index.html and README.md into admin/; no SQL or Webador changes.


### v57.2 — Consecutive recurring results (31 December 2026)

Individual sampling-site measurement trend charts highlight a run of the same plotted result on two or more consecutive distinct recorded sampling dates, using purple line segments and outlined points. The chart caption identifies the repeated result, number of dates and start/end dates (up to four detailed periods, with any additional periods counted and all shown on the chart). The existing green measurement line and blue dashed water-temperature overlay are otherwise unchanged. Repeated numeric values are compared exactly, not by rounded display; nitrate, phosphate and turbidity use the existing plotted bands/categories; coliform uses positive/negative detection, not bacterial concentration. Estimated oxygen saturation uses the existing calculated value. Multiple readings on one date count as one date only if all are valid and agree; missing/invalid or conflicting same-day readings break the run. Undated observations cannot be ordered and are excluded from trend detection. Consecutive means successive recorded sampling dates for that site within the report range, not necessarily consecutive calendar days. A repeated value/band does not establish a statistically significant change, identical underlying concentrations, or continuous conditions between dates. Non-consecutive recurrence is deliberately deferred.

The change uses the same chart renderer for on-screen reports, enlarged charts and future generated PDF/monthly reports. Existing archived PDFs, CSVs, sample coverage charts, report scope, database and public/scheduler pages remain unchanged. Replace the three files in admin/ with this v57.1-based update. No Webador or Supabase changes are needed.

### v57.3 — Measurement charts enabled by default

Supersedes earlier instructions requiring the Chart measurements accordion to be expanded. The new Include measurement charts switch is visible above the accordion and defaults to On. Nitrate, Phosphate and Turbidity remain the default measurement choices; expand the accordion to select different measurements. Closing the accordion does not disable charts or invalidate an already generated report. Turning the switch Off excludes measurement comparison and site-trend charts from subsequently generated screen/PDF reports, retaining the sample records per site coverage chart and all result tables. Measurement preferences are preserved while switched off; switching on restores them. Generate the report again after changing the switch or measurement choices. The switch and selected measurements are retained in the existing per-user session report preferences (including returning from a PDF); new users/sessions without saved preferences default to On, and older preferences without the switch also default to On. Date-range disclosure behaviour is unchanged. Monthly report schedule/chart choices, previously archived files and CSV contents are unaffected. Retains v57.2 recurring-result overlays and v57.1 combined coverage chart.

Replace admin/index.html, admin/admin.js, admin/report-charts.js and admin/README.md together; no Webador or Supabase changes. Syntax and mocked control/session tests passed. Live browser visual and PDF output checks remain for deployment.


### v57.4 — Chart switch inside Chart measurements panel

The Include measurement charts switch now sits directly below the Chart measurements accordion heading, outside the measurement-choice fieldset so it remains usable when the fieldset is disabled. The accordion remains closed by default; the saved switch state still controls screen/PDF reports independently of disclosure. No JavaScript, chart rendering, default selections, session persistence, monthly-report or other module changes. Install index.html and README.md over v57.3; retain v57.3 admin.js and report-charts.js.


### v57.5 — All measurement charts selected by default

All available measurements, including estimated oxygen saturation, are now checked initially (superseding the earlier three-measurement default). A new report session includes all measurement charts when the switch is On, regardless of whether the Chart measurements accordion is expanded. Existing per-user saved session choices remain respected; use Select all once in a session with older saved choices to include everything. The switch, accordion, recurring-result highlighting, sample coverage, report exports and scheduled monthly report settings otherwise remain unchanged. Replace index.html, report-charts.js and README.md over v57.4 and retain the v57.3 admin.js.

### v57.6 — Individual water-quality screening assessments

Individual recorded measurements and the latest dated reading in each site summary now show a colour-coded, written assessment beneath the original result. The text is also retained in newly exported PDFs, including future monthly reports generated by the existing workflow. All chart defaults, overlays, scheduling, report scope, archive management and CSV exports are unchanged.

Nitrate uses the public map's recorded bands: below 0.2, 0.2–0.5, 0.5–1 mg/L = Good; 1–2 = Fair (moderate); 2–5, 5–10 and above 10 = Poor. Phosphate uses below 0.02, 0.02–0.05, 0.05–0.1 mg/L = Good; 0.1–0.2 = Fair; 0.2–0.5, 0.5–1 and above 1 = Poor. These are band interpretations, not precise concentration estimates. Turbidity below 14 NTU = Excellent; recorded values 14–40 = Fair; higher = Poor. pH 6.5–8.5 = Good, 6–below 6.5 or above 8.5–9 = Fair, otherwise Poor within the physically valid 0–14 range. Dissolved oxygen: at least 8 ppm Excellent, 6–below 8 Good, 4–below 6 Fair, 2–below 4 Poor, below 2 Very Poor (non-negative readings). BOD: the existing 0, 4 and 8 ppm reference values correspond to Excellent, Good and Fair, respectively; other calculated results are not graded. Estimated oxygen saturation retains the existing descriptive thresholds. Temperature and salinity are not graded.

Coliform screening: negative = Good, detected below the project threshold = Fair, elevated (20 in the source represents above 20 per 100 mL) or explicit positive = Poor; elevated on a later distinct recorded date at the same site within the selected period = Very Poor. Duplicate same-day samples alone do not trigger this escalation. Undated readings cannot establish recurrence. Missing and unrecognised readings do not receive a quality grade. These are project screening interpretations, not a regulatory classification, evidence of bathing-water safety or a composite ecological site grade. Means, median bands and monthly comparison summaries are not graded.

Replace admin/index.html, admin/environment-agency-report.js, admin/report-pdf.js and admin/README.md over v57.5. No Webador, Supabase, or workflow changes. Existing archived PDFs are not modified. JavaScript syntax, threshold boundaries, coliform date/site handling, mocked DOM/PDF definition generation and byte-for-byte identical CSV export on the retained 64-record test dataset passed; actual browser rendering and PDF pagination should be checked after deployment.

### v57.7 — Separate assessment columns

The site summary, individual measurement tables and estimated oxygen saturation summary now display the recorded result and its colour-coded assessment in adjacent, separate columns. The dissolved oxygen detail table has a separate assessment for the recorded DO and for estimated saturation. Missing results show a dash in the corresponding assessment column. The existing grading method is unchanged; aggregate statistics remain ungraded. Wide tables scroll within their own panel on narrow screens. PDF table widths are adjusted for the extra columns while retaining portrait A4 and existing headers/footers. This also affects future monthly PDFs; existing archives and CSVs are unchanged.

Replace admin/index.html, admin/environment-agency-report.js, admin/report-pdf.js and admin/README.md together. No Webador, database or scheduler changes. Syntax, grade logic, separate-cell/row layout, mocked PDF table definitions and unchanged CSV tests passed; verify real PDF pagination and browser appearance after deployment.

### v57.8 — Dissolved oxygen table heading alignment

The eight-column dissolved oxygen detail table now uses intentional line breaks in longer headings, with "Water temp. (°C)" and "O₂ saturation (%, calculated)" to prevent awkward wrapping. The browser headings remain top-aligned. In the A4 PDF, a compact gutter, revised individual column widths and a slightly smaller 8.5pt header font allow every column heading to fit in at most two lines without splitting words. Other report tables, result/assessment values, colours, charts, CSV and existing archive files are unchanged. Future automated monthly PDFs use the same layout.

Replace admin/index.html, admin/environment-agency-report.js, admin/report-pdf.js and admin/README.md over v57.7. No database or Webador changes. Syntax, report structure, CSV and PDF-definition regression tests passed, and the heading widths were checked using Roboto Bold font metrics. Verify the rendered PDF after deployment.
