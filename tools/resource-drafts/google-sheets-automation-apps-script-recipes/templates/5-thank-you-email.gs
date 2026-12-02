// Template 5: Send a thank-you email to everyone who fills in the form
// Run setupThankYou once. Each person gets your message a few seconds after they submit.
const THANKS_NAME = 'Name';    // question titles, copied exactly
const THANKS_EMAIL = 'Email';
const THANKS_SUBJECT = 'Thanks, we got your message';
const THANKS_MESSAGE =
  'Hi {name},\n\n' +
  'Thanks for getting in touch. We read every message and will reply within one working day.\n\n' +
  'Little Kettle Café';

function setupThankYou() {
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'sendThankYou')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sendThankYou')
    .forSpreadsheet(SpreadsheetApp.getActive())
    .onFormSubmit()
    .create();
}

function sendThankYou(e) {
  const answers = e.namedValues;
  if (!answers[THANKS_EMAIL]) throw new Error('No question called "' + THANKS_EMAIL + '".');
  const to = String(answers[THANKS_EMAIL][0]).trim();
  if (!to.includes('@')) return;
  const name = answers[THANKS_NAME] ? String(answers[THANKS_NAME][0]).trim().split(' ')[0] : '';
  MailApp.sendEmail(to, THANKS_SUBJECT, THANKS_MESSAGE.replace('{name}', name || 'there'));
}
