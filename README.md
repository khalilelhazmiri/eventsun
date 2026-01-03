# ☀️ Eventsun

**Eventsun** is a full-stack event ticketing and QR check-in platform built as a real SaaS-style application using modern web technologies.

It allows users to create events, sell or distribute tickets, and validate attendees via QR codes, all through a secure API and a React dashboard.

---

## 🚀 Tech Stack

- **Backend:** Symfony 7 + API Platform
- **Frontend:** React (Vite + TypeScript)
- **Database:** MySQL 8
- **Auth:** JWT (LexikJWTAuthenticationBundle)
- **Infrastructure:** Docker + Nginx

---

## 🧱 Architecture
Browser
|
React (Vite)
|
Nginx (port 80)
|
Symfony API (/api)
|
MySQL


All services run inside Docker containers and communicate through a private Docker network.

---

## ✨ Features

- User registration & login (JWT authentication)
- Event creation and management
- Ticket types (free, paid, limited)
- Ticket purchase / reservation
- QR code generation & validation
- Organizer dashboard
- Public event pages
- API documentation (OpenAPI)

---

## 🧰 Requirements

You only need:

- **Docker Desktop**
- **Docker Compose**

No PHP, Node.js or MySQL installation is required on your machine.

---

## ⚙️ Installation

### 1️⃣ Clone the repository

```bash
git clone
cd eventsun
```
### 2️⃣ Start Docker containers
```
docker compose up -d --build
```

### 3️⃣ Install Symfony dependencies
```
docker compose exec backend composer install
```

### 4️⃣ Create the database
```
docker compose exec backend php bin/console doctrine:database:create
docker compose exec backend php bin/console doctrine:migrations:migrate
```
### 5️⃣ Generate JWT keys
```
docker compose exec backend php bin/console lexik:jwt:generate-keypair
```

### 6️⃣ Install frontend dependencies
```
docker compose exec frontend npm install
```

### 🌍 Access the app
```
Service	URL
Frontend	http://localhost
Symfony API	http://localhost/api
API Docs	http://localhost/api/docs
```
### 🔐 Create a test user
```
curl -X POST http://localhost/api/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@eventsun.com","password":"123456"}'
```






