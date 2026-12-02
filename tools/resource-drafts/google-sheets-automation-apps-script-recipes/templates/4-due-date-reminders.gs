// Template 4: Remind me when a due date gets close
// Run setupReminders once. Every morning you get one email listing what is
// due in the next few days or overdue. It also sends one right away as a test.
const REMIND_SHEET = 'Tasks';         // the tab's name
const REMIND_TASK = 'Task';           // column titles in row 1
const REMIND_DUE = 'Due date';
const REMIND_STATUS = 'Status';
const REMIND_DAYS_BEFORE = 3;
const REMIND_HOUR = 8;                // 8 = between 8 and 9 am
const REMIND_DONE = ['done', 'paid', 'cancelled'];

function setupReminders() {
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'sendDueReminders')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sendDueReminders')
    .timeBased()
    .everyDays(1)
    .atHour(REMIND_HOUR)
    .create();
  sendDueReminders();
}

function sendDueReminders() {
  const sheet = SpreadsheetApp.getActive().getSheetByName(REMIND_SHEET);
  if (!sheet) throw new Error('No tab called "' + REMIND_SHEET + '".');
  const rows = sheet.getDataRange().getValues();
  const titles = rows.shift();
  const col = (title) => {
    const i = titles.indexOf(title);
    if (i < 0) throw new Error('No column called "' + title + '" in row 1.');
    return i;
  };
  const task = col(REMIND_TASK), due = col(REMIND_DUE), status = col(REMIND_STATUS);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const soon = rows
    .filter((r) => r[due] instanceof Date)
    .filter((r) => !REMIND_DONE.includes(String(r[status]).trim().toLowerCase()))
    .map((r) => {
      const day = new Date(r[due]);
      day.setHours(0, 0, 0, 0);
      return { name: r[task], day, left: Math.round((day - today) / 86400000) };
    })
    .filter((t) => t.left <= REMIND_DAYS_BEFORE)
    .sort((a, b) => a.left - b.left);
  if (!soon.length) return;
  const tz = Session.getScriptTimeZone();
  const when = (n) => (n < 0 ? 'OVERDUE' : n === 0 ? 'Due today' : 'In ' + n + (n === 1 ? ' day' : ' days'));
  const lines = soon.map((t) => when(t.left) + ': ' + t.name + ' (' + Utilities.formatDate(t.day, tz, 'd MMM yyyy') + ')');
  MailApp.sendEmail(
    Session.getEffectiveUser().getEmail(),
    soon.length + (soon.length === 1 ? ' item' : ' items') + ' due soon',
    lines.join('\n') + '\n\nOpen the sheet: ' + SpreadsheetApp.getActive().getUrl()
  );
}
