import type { Metadata } from 'next';
import AccountDataDeletionView from '@/components/AccountDataDeletionView';

export const metadata: Metadata = {
  title: 'Account & Data Deletion | Sadhak App by Pranav Vallabhaneni',
  description:
    'Official account and personal data deletion portal for the Sadhak app (org.sahajayoga.telangana) published by Pranav Vallabhaneni and Sahaja Yoga Telangana Trust.',
  openGraph: {
    title: 'Account & Data Deletion | Sadhak App (Pranav Vallabhaneni)',
    description:
      'Request deletion of your Sadhak app account or personal data (org.sahajayoga.telangana) published by Pranav Vallabhaneni and Sahaja Yoga Telangana Trust.',
  },
};

export default function DeleteAccountPage() {
  return <AccountDataDeletionView mode="account" />;
}
