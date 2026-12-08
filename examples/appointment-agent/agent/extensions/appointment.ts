import appointment from "@mintelligence/eve-appointment";

import { appointmentConfig } from "../../appointment.config";

// Mounts the booking extension: the LINE channel (webhook /eve/v1/line), the booking tools
// (appointment__list_staff, appointment__get_available_slots, appointment__review_booking,
// appointment__book_appointment) and the booking instructions, with the settings in
// appointment.config.ts. docs/configuration.md describes each environment variable.
export default appointment(appointmentConfig);
