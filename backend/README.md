# Sadak Sewa Backend

Create `backend/.env` with the application's database and authentication settings, plus these Cloudinary credentials:

```env
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

Road damage photos are optional. Authenticated users can upload JPEG, PNG, or WebP images up to 5 MB; the backend uploads them to the `road-damage-reports` Cloudinary folder and stores the resulting secure URL with the report. Admins must add a completion photo before marking an issue as fixed, and can include an optional repair note. Reporting users can then compare the original and completed photos, read the note, and submit one star rating and comment in My Reports.

Admins can also move approved facility requests to in progress or completed. Completion notes and JPEG, PNG, or WebP images up to 5 MB are optional; uploaded request completion images are stored in the `facility-request-completions` Cloudinary folder. Completed facility requests are available on the public Completed Facilities page.

Issue priority weights are stored as a shared configuration document and referenced by each issue. After deploying this schema change, run `npm run link:issue-weights` from the backend directory once to link existing issues for MongoDB Compass schema visualization. New issues are linked automatically.
