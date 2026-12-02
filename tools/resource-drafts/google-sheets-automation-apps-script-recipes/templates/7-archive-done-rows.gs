// Template 7: Move finished rows to an Archive tab with one click
// Save, then reload the sheet. A new "Automations" menu appears next to Help.
// The first time you click it, Google asks you to allow access.
const ARCHIVE_FROM = 'Tasks';
const ARCHIVE_TO = 'Archive';          // created for you if it doesn't exist
const ARCHIVE_STATUS = 'Status';       // column title in row 1
const ARCHIVE_WHEN = ['done', 'paid', 'cancelled'];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Automations')
    .addItem('Archive finished rows', 'archiveDoneRows')
    .addToUi();
}

function archiveDoneRows() {
  const book = SpreadsheetApp.getActive();
  const from = book.getSheetByName(ARCHIVE_FROM);
  if (!from) throw new Error('No tab called "' + ARCHIVE_FROM + '".');
  const rows = from.getDataRange().getValues();
  const status = rows[0].indexOf(ARCHIVE_STATUS);
  if (status < 0) throw new Error('No column called "' + ARCHIVE_STATUS + '" in row 1.');
  let to = book.getSheetByName(ARCHIVE_TO);
  if (!to) {
    to = book.insertSheet(ARCHIVE_TO);
    to.appendRow(rows[0]);
  }
  const finished = [];
  for (let r = rows.length - 1; r >= 1; r--) {   // bottom up, so row numbers stay right
    if (ARCHIVE_WHEN.includes(String(rows[r][status]).trim().toLowerCase())) {
      finished.unshift(rows[r]);
      from.deleteRow(r + 1);
    }
  }
  finished.forEach((row) => to.appendRow(row)); // same order as they were
  const moved = finished.length;
  book.toast(moved + (moved === 1 ? ' row' : ' rows') + ' moved to ' + ARCHIVE_TO);
}
