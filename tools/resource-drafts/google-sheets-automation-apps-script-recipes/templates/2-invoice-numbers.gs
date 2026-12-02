// Template 2: Number invoices automatically
// Run setupInvoiceNumbers once. Type a client name in a new row and the row
// gets the next invoice number (INV-0001, INV-0002 ...) and today's date.
const INVOICE_SHEET = 'Invoices'; // the tab's name
const INVOICE_PREFIX = 'INV-';
const INVOICE_CLIENT_COLUMN = 3;  // column C holds the client name

function setupInvoiceNumbers() {
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'numberNewInvoices')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('numberNewInvoices')
    .forSpreadsheet(SpreadsheetApp.getActive())
    .onEdit()
    .create();
}

function numberNewInvoices(e) {
  const sheet = e.range.getSheet();
  if (sheet.getName() !== INVOICE_SHEET) return;
  if (e.range.getColumn() > INVOICE_CLIENT_COLUMN || e.range.getLastColumn() < INVOICE_CLIENT_COLUMN) return;
  const lock = LockService.getDocumentLock();
  lock.waitLock(10000);
  try {
    const used = sheet.getRange(2, 1, Math.max(sheet.getLastRow() - 1, 1), 1).getValues().flat();
    let last = used.reduce((max, v) => {
      const n = parseInt(String(v).replace(INVOICE_PREFIX, ''), 10);
      return isNaN(n) ? max : Math.max(max, n);
    }, 0);
    for (let r = Math.max(e.range.getRow(), 2); r <= e.range.getLastRow(); r++) {
      const [number, date, client] = sheet.getRange(r, 1, 1, 3).getValues()[0];
      if (client === '' || number !== '') continue;
      last++;
      sheet.getRange(r, 1).setValue(INVOICE_PREFIX + String(last).padStart(4, '0'));
      if (date === '') sheet.getRange(r, 2).setValue(new Date());
    }
  } finally {
    lock.releaseLock();
  }
}
