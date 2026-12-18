import type { Metadata } from 'next';
import AccountDataDeletionView from '@/components/AccountDataDeletionView';

export const metadata: Metadata = {
  title: 'Data Deletion Request | Sadhak App by Pranav Vallabhaneni',
  description:
    'Official personal data deletion portal for the Sadhak app (org.sahajayoga.telangana) published by Pranav Vallabhaneni and Sahaja Yoga Telangana Trust.',
  openGraph: {
    title: 'Data Deletion Request | Sadhak App (Pranav Vallabhaneni)',
    description:
      'Request deletion of specific personal data or your full account for the Sadhak app (org.sahajayoga.telangana) by Pranav Vallabhaneni.',
  },
};

export default function DeleteDataPage() {
  return <AccountDataDeletionView mode="data" />;
}
