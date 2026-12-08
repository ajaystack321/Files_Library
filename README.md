# SlideLibrary
Responsive document upload and library application.

## Features
- PDF/PPT/PPTX upload
- Word and Excel uploads
- Image and video uploads
- Folder uploads
- Search and categories
- Grid and list layouts
- PDF/image/video/audio preview
- Download and delete
- IndexedDB storage
- PWA installation

## Start
py -m http.server 8000

Open http://localhost:8000

## GitHub Pages
Push the main branch to GitHub.
Go to Settings > Pages > Deploy from a branch > main > /root.

## Storage limitation
Files are stored in the current browser's IndexedDB.
This is not cloud storage or cross-user sharing.
A backend is required for public document sharing.
