# Job Tracker

React and Vite job tracker with Supabase email and Google login, private resume storage, and application syncing across devices.

## Set up Supabase

1. Create a project at [Supabase](https://supabase.com/dashboard).
2. Open **SQL Editor** and run the contents of [supabase/setup.sql](supabase/setup.sql). This creates the applications table, private resume bucket, and per-user access policies.
3. Run [supabase/resume_library.sql](supabase/resume_library.sql) in the SQL Editor to enable the private, three-resume library. Existing projects only need this additional file.
4. In the project settings or Connect dialog, copy the project URL and publishable key (the legacy anon key also works). Never put a secret or service-role key in this app.
5. Copy `.env.example` to `.env.local` and fill in those values.
6. Under **Authentication → Sign In / Providers → Email**, turn on **Confirm email** and save.
7. Under **Authentication → URL Configuration**, set **Site URL** to your production Vercel URL. Add that URL and your local development origin (for example `http://localhost:5173`) to **Redirect URLs**. Use the exact origins you use to open the app.
8. Keep the default confirmation and recovery email links using `{{ .ConfirmationURL }}`. Configure custom SMTP for public email delivery if needed.

## Enable Google login

1. In Supabase, open **Authentication → Sign In / Providers → Google** and copy the displayed callback URL.
2. In [Google Auth Platform](https://console.cloud.google.com/auth/overview), configure the consent screen and create an OAuth client of type **Web application**. Add the copied Supabase callback URL to **Authorized redirect URIs**. Add your Vercel origin and local origin to **Authorized JavaScript origins**.
3. Copy the Google client ID and client secret into the Google provider settings in Supabase, enable the provider, and save. Keep the secret in Supabase only.
4. Under **Authentication → URL Configuration**, allow the exact Vercel and localhost origins used by the app as redirect URLs. Set the production Site URL to the Vercel URL.
5. Deploy the updated app and test **Continue with Google**. If the Google consent screen is in testing mode, add your Google account as a test user.

See the [Supabase Google login guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) for details.

## Run locally

```powershell
npm install
Copy-Item .env.example .env.local
# Edit .env.local with your Supabase values
npm run dev
```

Create an account and confirm the email link. Use **Forgot password?** to request a reset link. Links return to the origin where the request was made, so test production emails from the deployed site.

The Resume library holds up to three private PDFs per account. Select one when adding an application or upload a new PDF and choose to save it to the library. Applications keep their own copy if a library resume is removed.

Applications can have up to eight custom tags. Add or remove tags in the Tags field and select **Save** on an existing row. Use **Archive** to move a saved application to the Archived view and **Restore** to bring it back. Tags and archive state are stored with the existing application details, so no additional SQL setup is required.

Use **Columns** to show or hide fields in the application view. Company and Actions remain visible. Preferences are saved per account in the current browser. Hidden columns remain in your data and Excel exports.

## Application field limits

Company names allow 80 characters, roles 100, and notes 2,000. Each application allows 8 tags of up to 24 characters each.

For an existing Supabase project, run [application_limits.sql](supabase/application_limits.sql) in the SQL Editor to enforce these limits on database writes. New projects get the constraint from setup.sql. Existing rows are retained, and oversized rows need to be shortened before they can be saved again.

## Deploy to Vercel

Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your Vercel project's Environment Variables, then deploy from the project folder.

```powershell
npx vercel --prod
```

Vercel detects Vite and builds to `dist`. Redeploy after changing Vercel environment variables because Vite reads them at build time.

## Public landing page and search indexing

The public homepage includes a title, description, canonical URL and feature overview. The sitemap lists only the homepage. Account screens and signed-in views are marked `noindex` in the browser.

The canonical URL, [robots.txt](public/robots.txt) and [sitemap.xml](public/sitemap.xml) currently use `https://jobtracker-orpin.vercel.app/`. If you switch to a custom domain, update these files and `index.html` before deploying.

After deploying, add the production URL as a property in [Google Search Console](https://search.google.com/search-console), verify ownership, submit `sitemap.xml` under **Sitemaps**, and use **URL inspection** to request indexing of the homepage. Google decides when to index it.

## Old browser data

If the old local accounts exist on the same browser and site origin, the sheet offers an import after you sign in. Enter the old local username and password. Imported applications and PDFs are copied into the signed-in account. The original browser data remains in place. Importing again skips applications already imported. PDFs over 5 MB must be handled separately.

Localhost and the deployed site have separate browser storage. To import local development data, run the updated app on the same localhost origin used before. To import data from an older deployed site, deploy the updated app to that same site URL.

## Everyday safeguards

Passwords are managed by Supabase Auth. Application rows and resume files are restricted to their owner by database policies. Job links accept HTTP/HTTPS only, PDF uploads are limited to 5 MB, and deletion asks for confirmation. Select **Save** after editing a row.

```powershell
npm run lint
npm run build
```
