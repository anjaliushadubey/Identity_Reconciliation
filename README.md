# Identity Reconciliation

Identity reconciliation service built with **Express**, **Prisma 7**, and **MySQL**.

## Prerequisites

- Node.js 18+ installed
- MySQL server running
- A MySQL database created (example: `identity_reconciliation`)

---

## Setup and Run (Quick Start)

Run these commands sequentially in your terminal to get the project running.

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Environment Variables

Copy the template to create your local `.env` file.

**Linux/macOS**

```bash
cp .env.example .env
```

**Windows (PowerShell)**

```powershell
Copy-Item .env.example .env
```

> **Action Required:** Open the `.env` file and replace the placeholders with your actual database credentials and port before moving to the next step.

### 3. Initialize Database

Apply existing migrations and generate the Prisma Client.

```bash
npx prisma migrate deploy
npx prisma generate
```

### 4. Start the Server

Run the application in development mode with auto-reload.

```bash
npm run dev
```

### 5. Run Tests

Execute the test suite.

```bash
npm test
```

---

## Optional NPM Scripts

If you need to run specific database tasks or start the server in production mode, you can use these shortcuts.

```bash
npm run db:migrate    # Runs prisma migrate deploy
npm run db:generate   # Runs prisma generate
npm run db:setup      # Runs migration deploy and Prisma generate in one command
npm start             # Starts server in normal mode
```

---

## API Endpoints

### 1. Health Check

**Request**

```http
GET /
```

---

### 2. Identify Contact

**Request**

```http
POST /identify
```

**Request Body**

```json
{
    "email": "doc@example.com",
    "phoneNumber": "9999999999"
}
```
