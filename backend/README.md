# Backend setup

Create `backend/.env` with the application's database and authentication settings, plus these Cloudinary credentials:

```env
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

Road damage photos are optional. Authenticated users can upload JPEG, PNG, or WebP images up to 5 MB; the backend uploads them to the `road-damage-reports` Cloudinary folder and stores the resulting secure URL with the report. Admins must add a completion photo before marking an issue as fixed; users can then compare the original and completed photos in My Reports.
