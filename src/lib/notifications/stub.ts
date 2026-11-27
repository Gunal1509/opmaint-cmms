/**
 * Notification stub module.
 * In production this would connect to an SMS/Email/Push gateway.
 * For CMMS auditability and testing, it logs the simulated notification.
 */
export function sendNotificationStub(
  event: string,
  permitNumber: string,
  recipients: string[],
  detail?: string
) {
  console.log(
    `[STUB NOTIFICATION] Event: '${event}' | Permit: '${permitNumber}' | To: [${recipients.join(', ')}]${detail ? ` | Details: ${detail}` : ''}`
  );
}
