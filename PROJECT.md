# QueueCare: Health Center Patient Queue

**Developer:** Argiel Arnan (BSIT-3D) · **Users:** patient, front desk, nurse, display screen  
**Final pull request deadline:** Friday, December 4

---

## Problem statement

The Sta. Lumina Rural Health Unit serves 80 to 120 patients a day on a first-come basis. Patients arrive at 5 a.m. to
secure a spot and crowd the waiting area, unsure when they will be called. Staff call names aloud, and patients who
step out lose their turn.

## General objective

To develop a queue management system that issues numbers and shows the current queue live on a public display.

## Core modules (deliver all of them)

- Queue number issuance by service (consultation, prenatal, dental)
- Nurse panel: call next, skip, mark done
- Public display page that updates in real time (polling every few seconds)
- Patient status lookup by queue number
- Daily report: patients served and average waiting time

**Main CRUD resources (minimum):** Services, Queue numbers, Visits  
**Key feature beyond CRUD:** Queue numbers issued in order per service, a public display that refreshes every few seconds, and average waiting time

## Who can do what

Patients get a queue number for a service. Front desk staff issue and call numbers. Nurses record visits and see only
patients they serve. The display screen shows the queue but cannot change anything. Numbers are issued and called in
order for each service.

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
