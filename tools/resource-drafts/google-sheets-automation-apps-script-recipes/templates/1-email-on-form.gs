// Template 1: Email me when a form comes in
// Run setupFormEmail once. After that, every new form response is emailed to you.
const FORM_EMAIL_TO = ''; // leave empty to use your own Google address

function setupFormEmail() {
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'emailNewResponse')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('emailNewResponse')
    .forSpreadsheet(SpreadsheetApp.getActive())
    .onFormSubmit()
    .create();
}

function emailNewResponse(e) {
  const sheet = e.range.getSheet();
  const questions = sheet.getRange(1, 1, 1, e.values.length).getValues()[0];
  const lines = questions.map((q, i) => q + ': ' + e.values[i]);
  MailApp.sendEmail(
    FORM_EMAIL_TO || Session.getEffectiveUser().getEmail(),
    'New response: ' + sheet.getName(),
    lines.join('\n') + '\n\nOpen the sheet: ' + SpreadsheetApp.getActive().getUrl()
  );
}
