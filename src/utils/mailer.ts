import { format } from 'date-fns';
import { sendEmail } from '@/config/mail';
import { paymentStatusLabel } from '@/lib/upi';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface RegistrationRecord {
  _id?: string;
  receiptNumber?: string;
  name: string;
  eventTitle: string;
  age: number;
  amountPaid: number;
  state: string;
  city: string;
  transactionNumber: string;
  createdAt?: string;
  registeredAt?: string;
}

interface RegistrationEmailData extends RegistrationRecord {
  email: string;
  receiptNumber?: string;
  registrations?: RegistrationRecord[];
  /** UPI payment status; empty for free events and older registrations (shown as Confirmed). */
  paymentStatus?: string;
  /** Total actually asked for, in rupees, when it differs from the price (unique paise). */
  amountDue?: number;
  /** Link where the payer can see their payment and add the transaction ID. */
  paymentLink?: string;
}

export async function sendRegistrationEmail(data: RegistrationEmailData) {
  const records = data.registrations && data.registrations.length > 0 ? data.registrations : [data];
  const primaryRecord = records[0];
  const receiptNumber = data.receiptNumber || primaryRecord.receiptNumber || primaryRecord._id?.substring(0, 8) || 'N/A';
  const receiptDateValue = primaryRecord.createdAt || primaryRecord.registeredAt;
  const formattedDate = receiptDateValue
    ? format(new Date(receiptDateValue), 'dd MMM yyyy')
    : format(new Date(), 'dd MMM yyyy');
  const isBulk = records.length > 1;
  const totalAmount = data.amountDue ?? records.reduce((sum, record) => sum + (record.amountPaid || 0), 0);
  const paymentStatus = data.paymentStatus || '';
  const isConfirmed = !paymentStatus || paymentStatus === 'confirmed';
  const statusLabel = paymentStatusLabel(paymentStatus);
  const statusColor = isConfirmed ? '#2F855A' : '#B7791F';

  const participantSection = isBulk
    ? `
      <div class="section">
        <h3>Participants Information</h3>
        <table class="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Age</th>
              <th>Location</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            ${records
              .map(
                (record) => `
                  <tr>
                    <td>${escapeHtml(record.name)}</td>
                    <td>${record.age} years</td>
                    <td>${escapeHtml(record.city)}, ${escapeHtml(record.state)}</td>
                    <td>₹${record.amountPaid.toLocaleString()}</td>
                  </tr>
                `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `
    : `
      <div class="section">
        <h3>Participant Information</h3>
        <p><strong>Name:</strong> ${escapeHtml(primaryRecord.name)}</p>
        <p><strong>Age:</strong> ${primaryRecord.age} years</p>
        <p><strong>Location:</strong> ${escapeHtml(primaryRecord.city)}, ${escapeHtml(primaryRecord.state)}</p>
      </div>
    `;

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 700px; margin: 0 auto; padding: 20px; }
        .header { text-align: center; margin-bottom: 30px; }
        .receipt { border: 1px solid #ddd; padding: 20px; border-radius: 8px; }
        .section { margin-bottom: 20px; }
        .footer { text-align: center; margin-top: 30px; font-size: 14px; color: #666; }
        .amount { color: #2F855A; font-weight: bold; }
        .table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        .table th, .table td { border: 1px solid #ddd; padding: 10px; text-align: left; font-size: 14px; }
        .table th { background: #f7f3ef; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h2>Sahaja Yoga Telangana</h2>
          <p>${isConfirmed ? 'Event Registration Receipt' : 'Event Ticket'}</p>
        </div>
        
        <div class="receipt">
          <div class="section">
            <p><strong>Receipt #:</strong> ${escapeHtml(receiptNumber)}</p>
            <p><strong>Date:</strong> ${formattedDate}</p>
          </div>
          
          <div class="section">
            <h3>Event Details</h3>
            <p><strong>${escapeHtml(primaryRecord.eventTitle)}</strong></p>
          </div>
          
          ${participantSection}
          
          <div class="section">
            <h3>Payment Information</h3>
            <p><strong>Amount Paid:</strong> <span class="amount">₹${totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span></p>
            <p><strong>Transaction ID:</strong> ${escapeHtml(primaryRecord.transactionNumber || '-')}</p>
            <p><strong>Payment Status:</strong> <span style="color: ${statusColor};">${statusLabel}</span></p>
            ${!isConfirmed ? `<p style="color:#555">We'll email you again once the payment shows in our bank account. You can still attend with this ticket.</p>` : ''}
            ${!isConfirmed && data.paymentLink ? `<p><a href="${escapeHtml(data.paymentLink)}">See your payment</a></p>` : ''}
            ${isBulk ? `<p><strong>Participants:</strong> ${records.length}</p>` : ''}
          </div>
        </div>
        
        <div class="footer">
          <p>Thank you for registering for the event!</p>
          <p>For any inquiries, please contact us at info@sahajayogatelangana.org</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const messageId = await sendEmail(
    data.email,
    isConfirmed
      ? `Registration Confirmation - ${primaryRecord.eventTitle}`
      : `Your ticket (payment to be confirmed) - ${primaryRecord.eventTitle}`,
    htmlContent
  );

  return { messageId };
}
