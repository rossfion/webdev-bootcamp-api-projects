# Complete Web Development Bootcamp — Backend, APIs & Database Projects

A collection of exercises and capstone projects built while completing the backend, API, and database sections of **Dr. Angela Yu's Complete Web Development Bootcamp** [0.1.12].

## 📂 Repository Structure

```text
├── 1-Tacotown-Exercise/              # JSON parsing & Express routing (Taco Town)
├── 2-Bored-API-Exercise/             # Making server-side HTTP requests with Axios
├── 3-Capstone-API-Project/           # Capstone 4: Public API Integration (The Met Collection API)
├── 4-World-Capital-Quiz/             # PostgreSQL database setup & CSV data import (World Capitals)
├── 5-Flags-Quiz-Exercise/            # PostgreSQL querying & quiz logic (World Flags)
├── 6-Travel-Tracker-Exercise/        # PostgreSQL INSERT operations & SVG map highlighting
├── 7-Family-Travel-Tracker-Exercise/ # Relational PostgreSQL tables (JOINs) & multi-user tracking
├── 8-Permalist-Project/              # Full CRUD persistence & timestamps with PostgreSQL
└── 9-Capstone-BookNotes-Project/     # Capstone 5: Full-stack BookNotes app (PostgreSQL, Axios, Open Library API & AdminLTE)

🛠️ Tech Stack
•	Runtime & Framework: Node.js, Express.js
•	Templating: EJS
•	HTTP Client: Axios
•	Database: PostgreSQL (pg)
•	Environment & Security: dotenv
•	Frontend & UI: HTML5, CSS3, Bootstrap, AdminLTE
•	Tools: Git, GitHub, pgAdmin, Bruno (Postman alternative) [1]

🚀 How to Run Any Project Locally
1.	Clone the repository:
bash
git clone https://github.com/rossfion/webdev-bootcamp-api-projects.git
cd webdev-bootcamp-api-projects
``` [0.1.12]

2.	Navigate into a specific project folder:
bash
cd 9-Capstone-BookNotes-Project
``` [0.1.12]

3.	Install dependencies:
bash
npm install
``` [0.1.12]

4.	Set up the PostgreSQL database & environment variables:
o	Create the corresponding PostgreSQL database (e.g., world, permatodolist, or booknotes) and import the provided .csv or .sql schema files via psql or pgAdmin.
o	Create a .env file in the project folder and add your database password: [1]
env
DBPASSWORD=your_postgres_password

5.	Start the server:
bash
node index.js
``` [0.1.12]

Open your browser and visit `http://localhost:3000` [0.1.12].

📌 Progress Log
•	[x] JSON & Express Routing: Taco Town recipe selector
•	[x] Axios: Consuming external REST APIs (Bored API)
•	[x] Capstone 4: Public API web application (The Met Collection API v1 & v1.1)
•	[x] PostgreSQL: Relational database design, CSV imports, multi-table JOINs & full CRUD operations
•	[x] Capstone 5: Full-stack BookNotes web application integrating PostgreSQL, Axios, and the Open Library Covers API [1]

