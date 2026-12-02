// Template 8: Back up the whole spreadsheet every week
// Run setupBackup once. Every Monday morning a dated copy is saved to a
// "Sheet backups" folder in your Google Drive. It also makes one right away.
const BACKUP_FOLDER = 'Sheet backups';
const BACKUP_KEEP = 8;                 // how many weekly copies to keep

function setupBackup() {
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'backupSpreadsheet')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('backupSpreadsheet')
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.MONDAY)
    .atHour(7)
    .create();
  backupSpreadsheet();
}

function backupSpreadsheet() {
  const book = SpreadsheetApp.getActive();
  const found = DriveApp.getFoldersByName(BACKUP_FOLDER);
  const folder = found.hasNext() ? found.next() : DriveApp.createFolder(BACKUP_FOLDER);
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const prefix = book.getName() + ' backup ';
  const copy = DriveApp.getFileById(book.getId()).makeCopy(prefix + stamp, folder);
  // A sheet that collects form answers is copied together with its form.
  // The backup only needs the answers, so the extra form copy goes to the bin.
  const formUrl = SpreadsheetApp.openById(copy.getId()).getFormUrl();
  if (formUrl) DriveApp.getFileById(FormApp.openByUrl(formUrl).getId()).setTrashed(true);
  const copies = [];
  const files = folder.getFiles();
  while (files.hasNext()) {
    const f = files.next();
    if (f.getName().startsWith(prefix)) copies.push(f);
  }
  copies
    .sort((a, b) => b.getDateCreated() - a.getDateCreated())
    .slice(BACKUP_KEEP)
    .forEach((f) => f.setTrashed(true));
}
