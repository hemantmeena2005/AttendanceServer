# QR-Based Offline Attendance Tracking System

## 📌 Project Overview

This project is a **QR code–based attendance tracking system** designed to work **both online and offline**. Students can scan a QR code (or manually enter a 6‑digit code) to mark their attendance. The system uses **IndexedDB** to save attendance locally when offline and **syncs automatically** once internet connectivity is restored.

The backend provides APIs for session creation, QR generation, and attendance submission, while the frontend provides clean UI pages for students and admins.

---

## 🚀 Key Features


### **Teacher/Admin Side (admin.html)**

* Clean dashboard to view attendance
* Searchable, filterable table
* Statistics: total records, unique students, sessions
* CSV export option
* Auto-refresh support

### **Backend (server.js)**

* Session creation with QR + 6-digit attendance code
* Signed payload token creation
* HMAC SHA256 token verification
* Accepts attendance in batches
* Duplicate check system
* Simple in-memory storage for demonstration purposes
* Cross-origin support

---

## 🛠 Technologies Used

### **Frontend**

* HTML / CSS / JavaScript
* Dexie.js for IndexedDB
* jsQR for camera QR scanning

### **Backend**

* Node.js
* Express.js
* QRCode library
* Crypto (HMAC SHA256)

---

## 📂 Project Structure

```
attendance/
│
├── public/
│   ├── scanner.html
│   ├── admin.html
│
├── server.js
├── package.json
├── package-lock.json
└── README.md
```

---

## 🔧 How to Run Locally

### 1. Install dependencies

```bash
npm install
```

### 2. Start the server

```bash
node server.js
```

### 3. Open pages in browser

#### Student page

```
http://localhost:3000/scanner.html
```

#### Admin dashboard

```
http://localhost:3000/admin.html
```

To access on a phone connected to the same Wi‑Fi:

```
http://<your-lan-ip>:3000/scanner.html
```

Example:

```
http://192.168.69.249:3000/scanner.html
```

---

## 🎯 How Offline Mode Works

1. Student opens `scanner.html` (requires Wi-Fi).
2. Page loads all scripts (Dexie, camera code, UI).
3. Student turns off Wi-Fi.
4. Scans QR or enters 6‑digit code → data stored offline.
5. Once Wi-Fi is restored, the page automatically syncs pending attendance to server.

---

## 📡 Creating a Session (Teacher)

Use this API to create a session:

```bash
curl -X POST http://localhost:3000/api/sessions \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"math-101","ttlSeconds":600}'
```

This returns:

* QR code (base64)
* 6‑digit code
* Signed token
* Expiry

View QR in browser:

```
http://localhost:3000/api/sessions/math-101/qr
```

---

## 📊 Admin Dashboard Features

* View all attendance logs
* Search by student/session/server ID
* Filter by session and status
* Sort and browse records
* Export all data as CSV

---

## 🚀 Future Improvements

* Add proper database (PostgreSQL)
* User authentication for teachers
* Push notifications when sync completes
* Real-time updates using WebSockets
* Convert scanner page into PWA (installable offline app)

# AttendanceServer
