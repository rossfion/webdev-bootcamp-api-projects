# Complete Web Development Bootcamp — Backend, APIs & Database Projects

A collection of exercises and capstone projects built while completing the backend, API, and database sections of **Dr. Angela Yu's Complete Web Development Bootcamp**.

## 📂 Repository Structure

```text
├── 1-Tacotown-Exercise/        # JSON parsing & Express routing (Taco Town)
├── 2-Bored-API-Exercise/       # Making server-side HTTP requests with Axios
├── 3-Capstone-API-Project/     # Capstone Project: Public API Integration (The Met Collection API)
├── postgresql-projects/        # Relational databases, SQL queries & pg integration
└── capstone-database/          # Capstone Project: Full-Stack App with PostgreSQL
```

_(Folder names will be updated as each section is completed.)_

## 🛠️ Tech Stack

- **Runtime & Framework:** Node.js, Express.js
- **Templating:** EJS
- **HTTP Client:** Axios
- **Database:** PostgreSQL (`pg`)
- **Tools:** Git, GitHub, Bruno (Postman alternative)

## 🚀 How to Run Any Project Locally

1. **Clone the repository:**

   ```bash
   git clone https://github.com/rossfion/webdev-bootcamp-api-projects.git
   cd webdev-bootcamp-api-projects
   ```

2. **Navigate into a specific project folder:**

   ```bash
   cd 3-Capstone-API-Project
   ```

3. **Install dependencies:**

   ```bash
   npm install
   ```

4. **Set up environment variables** _(for projects requiring API keys or database credentials)_:
   Create a `.env` file in the project folder and add your keys/credentials.

5. **Start the server:**

   ```bash
   node index.js
   ```

   Open your browser and visit `http://localhost:3000`.

## 📌 Progress Log

- [x] **JSON & Express Routing:** Taco Town recipe selector
- [x] **Axios:** Consuming external REST APIs (Bored API)
- [x] **Capstone 4:** Public API web application (The Met Collection API v1 & v1.1)
- [ ] **PostgreSQL:** Database design & CRUD operations
- [ ] **Capstone 2:** Database-backed web application
