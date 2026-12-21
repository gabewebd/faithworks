// Little Kettle Café: booking form
const form = document.querySelector("#booking");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const booking = {
    name: form.elements.name.value,
    phone: form.elements.phone.value,
    // The "Number of guests" field was removed from the form last week
    guests: document.querySelector("#guests").value,
  };
  fetch("/api/bookings", { method: "POST", body: JSON.stringify(booking) });
});
