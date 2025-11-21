# Window Measurements Application

This is a simple application for recording window measurements for different projects. It's designed for easy deployment on shared hosting with cPanel or any FTP client.

## 🚀 Instant Deployment (No Terminal!)

1.  **Prerequisites:** This application requires Python 3.8+ and `pip`. You will also need to install the dependencies listed in `requirements.txt`. On many shared hosts, you can do this by running `pip install --user -r requirements.txt`.
2.  **Upload:** Unzip the `okna-app.zip` file. Upload all the files and folders to the desired location on your web server (e.g., `/public_html/windows/`).
3.  **Install:** Open your web browser and navigate to the `installer.php` script (e.g., `https://yourdomain.com/windows/installer.php`).
4.  **Configure:** Follow the on-screen instructions to configure your database.
5.  **Done:** Once the installation is complete, the installer will guide you to delete itself for security. Your application is now ready to use!

## ✨ Features

*   **Project Management:** Create and manage multiple projects.
*   **Window Measurement:** Add, edit, and delete window measurements for each project.
*   **Simple Interface:** A clean and modern user interface built with Vue.js and Tailwind CSS.
*   **PWA Ready:** "Install" the application to your mobile device for easy access.
*   **Offline Support:** The application can be used even without an internet connection.

## 🛠️ Tech Stack

*   **Backend:** Flask (Python) running as a CGI script.
*   **Frontend:** Vue.js 3 (CDN).
*   **Database:** SQLite (default) or MySQL.
*   **Styling:** Tailwind CSS (CDN).
