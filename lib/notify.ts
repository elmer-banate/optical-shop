// Reminder delivery. Replace the bodies with a real SMS (e.g. Semaphore/Twilio) or SMTP provider.
export async function sendSms(to: string, message: string) {
  console.log(`[SMS -> ${to}] ${message}`);
  return true;
}
export async function sendEmail(to: string, subject: string, message: string) {
  console.log(`[EMAIL -> ${to}] ${subject}: ${message}`);
  return true;
}
