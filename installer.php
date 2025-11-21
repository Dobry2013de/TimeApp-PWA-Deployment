<?php
// Manus AI v5 ULTRA IDE - Web Installer
// This is a self-contained installer for a zero-terminal deployment.

error_reporting(E_ALL);
ini_set('display_errors', 1);
session_start();

$step = isset($_GET['step']) ? (int)$_GET['step'] : 1;
$base_path = rtrim(str_replace('installer.php', '', $_SERVER['SCRIPT_NAME']), '/');

function check_requirements() {
    $errors = [];
    if (version_compare(PHP_VERSION, '7.4', '<')) {
        $errors[] = 'PHP version 7.4 or higher is required. You have ' . PHP_VERSION;
    }
    if (!is_writable(__DIR__)) {
        $errors[] = 'The root directory is not writable. Please check permissions.';
    }
    if (!is_writable(__DIR__ . '/app')) {
        $errors[] = 'The /app directory is not writable.';
    }
     if (!file_exists('install/schema.sql')) {
        $errors[] = 'The install/schema.sql file is missing.';
    }
    return $errors;
}

function write_env_file($config) {
    $env_content = "SECRET_KEY='" . bin2hex(random_bytes(24)) . "'\n";
    if ($config['db_type'] === 'sqlite') {
        $db_path = realpath(__DIR__ . '/app') . '/' . $config['db_name'];
        $env_content .= "DATABASE_URL='sqlite:///{$db_path}'\n";
    } else {
        $env_content .= "DATABASE_URL='mysql+pymysql://{$config['db_user']}:{$config['db_password']}@{$config['db_host']}/{$config['db_name']}'\n";
    }
    return file_put_contents('.env', $env_content) !== false;
}


function install_database($config) {
    $schema = file_get_contents('install/schema.sql');
    if ($schema === false) {
        return "Could not read schema.sql.";
    }

    if ($config['db_type'] === 'sqlite') {
        try {
            $db_path = __DIR__ . '/app/' . $config['db_name'];
            if (file_exists($db_path)) {
                unlink($db_path);
            }
            $pdo = new PDO('sqlite:' . $db_path);
            $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            $pdo->exec($schema);
            return true;
        } catch (PDOException $e) {
            return "SQLite Error: " . $e->getMessage();
        }
    } else { // MySQL
        try {
            $pdo = new PDO("mysql:host={$config['db_host']};dbname={$config['db_name']}", $config['db_user'], $config['db_password']);
            $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            $pdo->exec($schema);
            return true;
        } catch (PDOException $e) {
            return "MySQL Error: " . $e->getMessage();
        }
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if ($step === 2) {
        $_SESSION['config'] = [
            'db_type' => $_POST['db_type'],
            'db_host' => $_POST['db_host'] ?? 'localhost',
            'db_name' => $_POST['db_name'],
            'db_user' => $_POST['db_user'] ?? '',
            'db_password' => $_POST['db_password'] ?? ''
        ];

        // Test MySQL connection
        if ($_POST['db_type'] === 'mysql') {
            try {
                new PDO("mysql:host={$_POST['db_host']};dbname={$_POST['db_name']}", $_POST['db_user'], $_POST['db_password']);
            } catch (PDOException $e) {
                $db_error = "Database connection failed: " . $e->getMessage();
            }
        }

        if (!isset($db_error)) {
             header('Location: installer.php?step=3');
             exit;
        }

    } elseif ($step === 3) {
        $config = $_SESSION['config'];
        $install_result = install_database($config);

        if ($install_result === true) {
             if (write_env_file($config)) {
                header('Location: installer.php?step=4');
                exit;
             } else {
                 $install_error = "Failed to write .env file. Check permissions.";
             }
        } else {
            $install_error = $install_result;
        }
    }
}

if (isset($_GET['cleanup'])) {
    // Self-destruct sequence
    unlink('installer.php');
    unlink('install/schema.sql');
    unlink('install/config.json');
    rmdir('install');
    header('Location: ' . $base_path . '/');
    exit;
}

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Application Installer</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-100">
    <div class="container mx-auto max-w-2xl mt-12">
        <div class="bg-white rounded-lg shadow-lg p-8">
            <h1 class="text-3xl font-bold mb-2 text-center text-gray-800">Application Installer</h1>
            <div class="w-full bg-gray-200 rounded-full h-2.5 mb-6">
                <div class="bg-blue-600 h-2.5 rounded-full" style="width: <?php echo ($step / 4) * 100; ?>%"></div>
            </div>

            <?php if ($step === 1): ?>
                <h2 class="text-xl font-semibold mb-4">Step 1: System Requirements</h2>
                <?php $errors = check_requirements(); ?>
                <?php if (empty($errors)): ?>
                    <div class="p-4 bg-green-100 text-green-800 rounded-md">
                        All requirements are met. You can proceed with the installation.
                    </div>
                    <a href="installer.php?step=2" class="block w-full text-center bg-blue-600 text-white font-bold py-2 px-4 rounded-lg mt-6 hover:bg-blue-700 transition">
                        Start Installation
                    </a>
                <?php else: ?>
                     <div class="p-4 bg-red-100 text-red-800 rounded-md">
                        <p class="font-bold">The following errors were found:</p>
                        <ul class="list-disc list-inside mt-2">
                            <?php foreach ($errors as $error): ?>
                                <li><?php echo $error; ?></li>
                            <?php endforeach; ?>
                        </ul>
                    </div>
                <?php endif; ?>
            <?php elseif ($step === 2): ?>
                 <h2 class="text-xl font-semibold mb-4">Step 2: Database Configuration</h2>
                 <?php if (isset($db_error)): ?>
                    <div class="p-4 bg-red-100 text-red-800 rounded-md mb-4">
                        <?php echo $db_error; ?>
                    </div>
                 <?php endif; ?>
                 <form method="POST" action="installer.php?step=2" id="db-form">
                    <div class="mb-4">
                        <label class="block text-gray-700">Database Type</label>
                        <select name="db_type" id="db_type_select" class="w-full mt-1 p-2 border rounded-md">
                            <option value="sqlite" selected>SQLite (Recommended)</option>
                            <option value="mysql">MySQL</option>
                        </select>
                    </div>

                    <div id="sqlite-fields">
                         <div class="mb-4">
                            <label for="db_name_sqlite" class="block text-gray-700">Database File Name</label>
                            <input type="text" name="db_name" id="db_name_sqlite" value="database.db" class="w-full mt-1 p-2 border rounded-md">
                        </div>
                    </div>

                    <div id="mysql-fields" class="hidden space-y-4">
                        <div class="mb-4">
                            <label for="db_host" class="block text-gray-700">Database Host</label>
                            <input type="text" name="db_host" id="db_host" value="localhost" class="w-full mt-1 p-2 border rounded-md">
                        </div>
                        <div class="mb-4">
                            <label for="db_name_mysql" class="block text-gray-700">Database Name</label>
                            <input type="text" name="db_name_mysql" id="db_name_mysql" class="w-full mt-1 p-2 border rounded-md">
                        </div>
                         <div class="mb-4">
                            <label for="db_user" class="block text-gray-700">Database User</label>
                            <input type="text" name="db_user" id="db_user" class="w-full mt-1 p-2 border rounded-md">
                        </div>
                        <div class="mb-4">
                            <label for="db_password" class="block text-gray-700">Database Password</label>
                            <input type="password" name="db_password" id="db_password" class="w-full mt-1 p-2 border rounded-md">
                        </div>
                    </div>
                     <button type="submit" class="w-full text-center bg-blue-600 text-white font-bold py-2 px-4 rounded-lg mt-6 hover:bg-blue-700 transition">
                        Next
                    </button>
                 </form>
                 <script>
                    const dbTypeSelect = document.getElementById('db_type_select');
                    const sqliteFields = document.getElementById('sqlite-fields');
                    const mysqlFields = document.getElementById('mysql-fields');
                    const dbNameSqlite = document.getElementById('db_name_sqlite');
                    const dbNameMysql = document.getElementById('db_name_mysql');

                    function toggleFields() {
                        if (dbTypeSelect.value === 'sqlite') {
                            sqliteFields.style.display = 'block';
                            mysqlFields.style.display = 'none';
                            dbNameSqlite.name = 'db_name';
                            dbNameMysql.name = 'db_name_mysql';
                        } else {
                            sqliteFields.style.display = 'none';
                            mysqlFields.style.display = 'block';
                            dbNameSqlite.name = 'db_name_sqlite';
                            dbNameMysql.name = 'db_name';
                        }
                    }
                    dbTypeSelect.addEventListener('change', toggleFields);
                    toggleFields(); // Initial call
                 </script>
            <?php elseif ($step === 3): ?>
                 <h2 class="text-xl font-semibold mb-4">Step 3: Finalize Installation</h2>
                 <?php if (isset($install_error)): ?>
                    <div class="p-4 bg-red-100 text-red-800 rounded-md mb-4">
                        <strong>Installation Failed:</strong> <?php echo $install_error; ?>
                        <a href="installer.php?step=2" class="font-bold underline">Go Back</a>
                    </div>
                 <?php else: ?>
                    <div class="p-4 bg-gray-100 text-gray-800 rounded-md">
                       <p>Ready to install the database and create the configuration file.</p>
                       <p class="font-bold mt-2">Database: <?php echo htmlspecialchars($_SESSION['config']['db_type']); ?></p>
                       <p class="font-bold">Database Name: <?php echo htmlspecialchars($_SESSION['config']['db_name']); ?></p>
                    </div>
                     <form method="POST" action="installer.php?step=3">
                        <button type="submit" class="w-full text-center bg-green-600 text-white font-bold py-2 px-4 rounded-lg mt-6 hover:bg-green-700 transition">
                            Install Now
                        </button>
                    </form>
                 <?php endif; ?>
            <?php elseif ($step === 4): ?>
                <h2 class="text-xl font-semibold mb-4 text-center">🎉 Installation Complete! 🎉</h2>
                <div class="p-4 bg-green-100 text-green-800 rounded-md text-center">
                    <p>Your application has been installed successfully.</p>
                </div>
                <a href="<?php echo $base_path; ?>/" class="block w-full text-center bg-blue-600 text-white font-bold py-2 px-4 rounded-lg mt-6 hover:bg-blue-700 transition">
                    Go to Your Application
                </a>
                 <div class="mt-8 p-4 bg-yellow-100 text-yellow-800 rounded-md text-center">
                    <p class="font-bold">Important Security Step</p>
                    <p>For security reasons, you must delete the installer files.</p>
                     <a href="installer.php?cleanup=true" class="block w-1/2 mx-auto text-center bg-red-600 text-white font-bold py-2 px-4 rounded-lg mt-4 hover:bg-red-700 transition">
                        Delete Installer
                    </a>
                </div>
            <?php endif; ?>
        </div>
    </div>
</body>
</html>
