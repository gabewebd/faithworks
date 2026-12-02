// Template 3: Add form bookings to Google Calendar
// Run setupBookings once. Each new booking becomes an event in your calendar.
// The names below must match your form's questions exactly.
const BOOKING_NAME = 'Name';
const BOOKING_EMAIL = 'Email';
const BOOKING_WHEN = 'Date and time'; // a Date question with "Include time" on
const BOOKING_MINUTES = 60;
const BOOKING_CALENDAR_ID = '';       // leave empty to use your main calendar
const BOOKING_INVITE_GUEST = false;   // true = also email the guest an invite

function setupBookings() {
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'addBookingToCalendar')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('addBookingToCalendar')
    .forSpreadsheet(SpreadsheetApp.getActive())
    .onFormSubmit()
    .create();
}

function addBookingToCalendar(e) {
  const sheet = e.range.getSheet();
  const questions = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const row = sheet.getRange(e.range.getRow(), 1, 1, questions.length).getValues()[0];
  const answer = (question) => {
    const i = questions.indexOf(question);
    if (i < 0) throw new Error('No column called "' + question + '". Copy the question title exactly.');
    return row[i];
  };
  const start = answer(BOOKING_WHEN);
  if (!(start instanceof Date)) {
    throw new Error('"' + BOOKING_WHEN + '" is not a date. Turn on "Include time" for that question.');
  }
  const end = new Date(start.getTime() + BOOKING_MINUTES * 60 * 1000);
  const calendar = BOOKING_CALENDAR_ID
    ? CalendarApp.getCalendarById(BOOKING_CALENDAR_ID)
    : CalendarApp.getDefaultCalendar();
  const options = { description: 'Booked through the form.\nEmail: ' + answer(BOOKING_EMAIL) };
  if (BOOKING_INVITE_GUEST) {
    options.guests = answer(BOOKING_EMAIL);
    options.sendInvites = true;
  }
  calendar.createEvent('Booking: ' + answer(BOOKING_NAME), start, end, options);
}
