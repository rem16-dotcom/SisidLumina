## My system: SisidLumina: Dive Center Bookings

**Developer:** Remiel Ucat (BSIT-3B)

### The problem in my own words
A dive center on the Sta. Lumina coast takes trip bookings through chat, and the staff only check certification cards when guests arrive at the pier. Because of this, boats sometimes get more guests than they can carry, and divers without the right certification can end up booked on deep dives. My system will check the boat's capacity and the diver's certification before accepting any booking.

### Roles
| Role | What they can do |
| --- | --- |
| Dive staff | Add, edit, and delete dive trips; manage diver records; verify divers' certifications; view all bookings |
| Diver | Log in, browse trips, book a trip, and view or cancel only their own bookings, but only after their certification is verified |

### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| users | id, name, email, password_hash, role (staff or diver) |
| divers | id, user_id, full_name, certification_level, is_verified |
| dive_trips | id, site, depth, boat_capacity, required_level, trip_date |
| bookings | id, diver_id, trip_id, status, created_at |

### Key feature
The system refuses a booking if the boat is already full or if the diver's certification level is lower than the trip requires. This has to be checked in PHP because someone could skip the React page and send requests straight to the API, and only the server-side check can't be bypassed.

### Rules (who can do what)
- Only dive staff can create, edit, or delete dive trips.
- Only dive staff can verify a diver's certification.
- A diver can book a trip only if their certification is verified.
- A diver can view and cancel only their own bookings, never other divers'.
- A booking is rejected when the trip is full or the diver's level is below the trip's required level.
