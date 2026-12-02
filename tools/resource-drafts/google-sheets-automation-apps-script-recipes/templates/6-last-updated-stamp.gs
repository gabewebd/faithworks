// Template 6: Stamp the date and time whenever a row changes
// Run setupLastUpdated once. Edit any row and its "Last updated" cell shows when.
const STAMP_SHEET = 'Tasks';           // the tab's name
const STAMP_COLUMN = 'Last updated';   // column title in row 1

function setupLastUpdated() {
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'stampLastUpdated')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('stampLastUpdated')
    .forSpreadsheet(SpreadsheetApp.getActive())
    .onEdit()
    .create();
}

function stampLastUpdated(e) {
  const sheet = e.range.getSheet();
  if (sheet.getName() !== STAMP_SHEET) return;
  const titles = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const col = titles.indexOf(STAMP_COLUMN) + 1;
  if (col === 0) throw new Error('No column called "' + STAMP_COLUMN + '" in row 1.');
  if (e.range.getColumn() === col && e.range.getLastColumn() === col) return;
  const first = Math.max(e.range.getRow(), 2);
  const rows = e.range.getLastRow() - first + 1;
  if (rows < 1) return;
  sheet.getRange(first, col, rows, 1)
    .setValue(new Date())
    .setNumberFormat('d mmm yyyy, h:mm am/pm');
}
