/**
 * The booking library, set up with this mount's settings. Everything in the
 * extension imports the library through this module, so the settings are in
 * place before any of it runs.
 */

import { configureAppointments } from "@mintelligence/eve-appointment-core";

import extension from "../extension";

// Read on each call, not here: the mount's config is only known once the agent mounts the extension.
configureAppointments(() => extension.config);

export * from "@mintelligence/eve-appointment-core";
