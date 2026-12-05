import { redirect } from 'next/navigation';

// Scanning and uploading are one page now: it reads the sheet and lets you check the seekers before saving.
export default function ScanPage() {
  redirect('/add-seeker/upload');
}
