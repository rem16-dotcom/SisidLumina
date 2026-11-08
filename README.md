## My system: <SisidLumina: Dive Center Bookings name from PROJECT.md>

**Developer:** <Remiel Ucat> (<BSIT-3B>)

### The problem in my own words
A dive center takes boat bookings through chat and checks certification cards at the pier. So two things go wrong:

Boats get overbooked.
Uncertified people sign up for deep dives.

### Roles
<role 1> Dive staff manage trips and verify certifications.
<role 2> Divers book and cancel only their own trips, and only after their certification is verified.

### Resources (my database tables)
<resource 1> Divers need a certification level, and probably a verified yes/no.
<resource 2> Dive trips need a site, a depth, and boat capacity. They also need a required certification level, because the key feature compares it to the diver’s level.
<resource 3> Bookings link a diver to a trip, so they need the ids of both.

### Key feature
The system refuses a booking if the boat is full or the diver’s certification is below the trip’s required level. It must be checked in PHP, not only React, because anyone can bypass the React page (for example by sending requests directly to the API). PHP runs on the server, where users can’t tamper with it.

### Rules (who can do what)
<rule 1> Who can create or edit trips?
<rule 2>. What can a diver do with bookings, and whose bookings can they touch?
<rule 3>. What must be true before a diver is allowed to book?