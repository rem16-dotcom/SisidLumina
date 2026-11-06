# SisidLumina: Dive Center Bookings

**Developer:** Remiel Ucat (BSIT-3B) · **Users:** Dive staff, Diver  
**Final pull request deadline:** Friday, December 4

---

## Problem statement

A dive center on the Sta. Lumina coast books boat trips through chat and checks certification cards at the pier. Trips
get overbooked, and uncertified guests have signed up for deep dives.

## General objective

To develop a booking system that checks boat capacity and diver certification.

## Core modules (deliver all of them)

- Login for each role (Dive staff, Diver), with pages and API checks per role
- Divers (with certification level): full CRUD
- Dive trips (site, depth, boat capacity): full CRUD
- Bookings: full CRUD
- Key feature: a booking is refused when the boat is full or the diver's certification level is below the trip's required level
- Search or filter on the main list, with pagination once records pass 20

**Main CRUD resources (minimum):** Divers, Dive trips, Bookings  
**Key feature beyond CRUD:** A booking is refused when the boat is full or the diver's certification level is below the trip's required level

## Who can do what

Dive staff manage trips and verify certifications. Divers book and cancel only their own trips, and only after their
certification is verified.

---

## Requirements for every IT304 system

| Area | Requirement |
| --- | --- |
| Stack | React (Vite) frontend + PHP API in `api/` + MySQL in `database.sql`, on the IT304 template |
| Login and roles | Login with hashed passwords; every PHP endpoint checks the user's role on the server |
| CRUD | Full create, read, update, delete on at least 3 resources |
| Key feature | The feature above works and is enforced in PHP, not only in React |
| Security | Prepared statements only (`?` placeholders), no passwords in the code |
| Data | `database.sql` creates all tables and sample data, and can be imported twice. Your live site is public: sample data only |
| Design | Works on a phone and a laptop |
| Workflow | Work on `dev`; every release goes through a pull request to `main` |

## How to build it: **P**roblems **R**equire **D**ata, **A**PIs, **F**rontends, **T**ests

| Step | Do this | By |
| --- | --- | --- |
| 1. Problem | List the pain points above and what your system must guarantee | Nov 11 |
| 2. Requirements | Write your roles, resources and rules (who can do what) in your README | Nov 11 |
| 3. Database | `database.sql`: one table per resource, foreign keys, sample data | Nov 18 |
| 4. API | `api/*.php`: login, roles, CRUD, the key feature | Nov 25 |
| 5. Frontend | React pages, one per task, phone-friendly | Nov 25 |
| 6. Test and deploy | Try to break each rule, build, push to `dev`, open a pull request | Dec 4 |

## How you'll be graded (100 points)

Graded on your **live site**, released from `main`, against this file. Full rubric: ask your instructor for the IT304 Final Project Rubric.

| Criterion | Points |
| --- | --- |
| Core modules: every module above works | 25 |
| Key feature: works and is enforced in PHP | 20 |
| Login and roles: hashed passwords, roles checked in PHP | 15 |
| Database: `database.sql` with tables, foreign keys, sample data | 10 |
| Security: prepared statements, no secrets in the code | 10 |
| Design: usable on a phone and a laptop | 10 |
| Workflow: steady commits, pull request by Dec 4 | 10 |

AI tools are allowed, but you must be able to explain any part of your code during the demo.
