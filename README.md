
## My system: QueueCare: Health Center Patient Queue

**Developer:** Argiel Arnan (BSIT3D)

### The problem in my own words
Sta. Lumina Rural Health Unit serves around 80 to 120 patients every day and managing the patient queue manually causes overcrowding and long waiting times. Patients have to arrive very early to secure their place, and some lose their turn when they step away because staff call their names aloud. QueueCare will help organize patients by issuing queue numbers for different services and displaying the current number being served so patients can monitor their status without constantly waiting in line.

### Roles
| Role | What they can do |
| --- | --- |
| Patient | Get a queue number for a selected service and check their current queue status. |
| Front Desk Staff | Register patients, issue queue numbers, and manage the calling of queue numbers. |
| Nurse | Call the next patient, skip a patient, mark a visit as done, and record patient visits. They can only access patients they are assigned to serve. |
| Display Screen | Show the current queue number and waiting queue for each service. It can only display information and cannot modify records. |

### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| Services | id, service_name, description, status |
| Queue Numbers | id, service_id, queue_number, patient_name, status, issued_at, called_at, completed_at |
| Visits | id, queue_number_id, nurse_id, visit_date, start_time, end_time, status |

### Key feature
QueueCare issues queue numbers in the correct order for each service, automatically updates the public display every few seconds, and calculates the average patient waiting time.

### Rules (who can do what)
- Patients can only get queue numbers for available services and check their own queue status.
- Front desk staff can register patients, issue queue numbers, and manage the patient queue.
- Nurses can call the next patient, skip a patient, mark visits as done, and access only patients they are authorized to serve.
- The public display can only show queue information and cannot issue, edit, or delete queue records.
- Only authorized users can access system functions based on their assigned roles.