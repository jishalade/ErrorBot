const path = require("path");
const fs = require("fs");

const DB_PATH = path.join(__dirname, "../../data/errorbot.db");

async function initDB() {
  const initSqlJs = require("sql.js");
  const SQL = await initSqlJs();

  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

  let sqlDb;
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    sqlDb = new SQL.Database(fileBuffer);
    console.log("✅ Database loaded from disk.");
  } else {
    sqlDb = new SQL.Database();
    console.log("✅ New database created.");
  }

  // Save helper
  function save() {
    const data = sqlDb.export();
    fs.writeFileSync(DB_PATH, Buffer.from(data));
  }

  // Run a single SQL statement with params, returns { lastInsertRowid, changes }
  function run(sql, params = []) {
    sqlDb.run(sql, params);
    const meta = sqlDb.exec("SELECT last_insert_rowid() as id, changes() as ch");
    const row = meta[0]?.values[0] ?? [0, 0];
    return { lastInsertRowid: row[0], changes: row[1] };
  }

  // Return first matching row as object, or undefined
  function get(sql, params = []) {
    const result = sqlDb.exec(sql, params);
    if (!result.length || !result[0].values.length) return undefined;
    const { columns, values } = result[0];
    return Object.fromEntries(columns.map((c, i) => [c, values[0][i]]));
  }

  // Return all matching rows as array of objects
  function all(sql, params = []) {
    const result = sqlDb.exec(sql, params);
    if (!result.length) return [];
    const { columns, values } = result[0];
    return values.map((row) => Object.fromEntries(columns.map((c, i) => [c, row[i]])));
  }

  // Execute DDL (no params, no return value needed)
  function exec(sql) {
    sqlDb.run(sql);
    save();
  }

  // Wrap multiple operations in a real SQLite transaction
  function transaction(fn) {
    return (...args) => {
      sqlDb.run("BEGIN TRANSACTION");
      try {
        const result = fn(...args);
        sqlDb.run("COMMIT");
        save();
        return result;
      } catch (e) {
        try { sqlDb.run("ROLLBACK"); } catch (_) {}
        throw e;
      }
    };
  }

  // Prepare returns an object with run/get/all bound to that SQL string
  function prepare(sql) {
    return {
      run: (...params) => {
        // params may be passed as (a, b, c) or ([a, b, c])
        const args = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
        const result = run(sql, args);
        save();
        return result;
      },
      get: (...params) => {
        const args = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
        return get(sql, args);
      },
      all: (...params) => {
        const args = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
        return all(sql, args);
      },
    };
  }

  const db = { prepare, exec, transaction, run, get, all, save };

  // Create tables
  exec(`
    CREATE TABLE IF NOT EXISTS errors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS patterns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      error_id INTEGER NOT NULL,
      pattern TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS resolution_steps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      error_id INTEGER NOT NULL,
      step_order INTEGER NOT NULL,
      step_text TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS chat_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      has_image INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const count = get("SELECT COUNT(*) as c FROM errors");
  if (!count || Number(count.c) === 0) {
    seedDatabase(db);
    console.log("✅ Database seeded with 12 error patterns.");
  } else {
    console.log(`✅ ${count.c} error entries loaded.`);
  }

  return db;
}

function seedDatabase(db) {
  const errors = [
    {
      title: "TypeError: Cannot read properties of undefined",
      category: "JavaScript",
      patterns: ["cannot read properties of undefined","cannot read property","typeerror: cannot read","is not a function"],
      steps: [
        "Check if the variable is initialized before accessing its properties.",
        "Add a null/undefined guard: `if (obj && obj.property) { ... }`",
        "Use optional chaining: `obj?.property?.nestedProp`",
        "Use nullish coalescing: `obj?.property ?? 'default'`",
        "Open DevTools → Console, click the error line to jump to the source."
      ]
    },
    {
      title: "ECONNREFUSED — Connection Refused",
      category: "Node.js / Network",
      patterns: ["econnrefused","connection refused","connect econnrefused","failed to connect"],
      steps: [
        "Verify the target server is running — check Task Manager (Windows).",
        "Check which process uses that port: `netstat -ano | findstr :3000`",
        "Confirm host/port in your `.env` match the running service.",
        "Check Windows Defender Firewall settings.",
        "Restart the service and re-run your application."
      ]
    },
    {
      title: "ModuleNotFoundError / Cannot find module",
      category: "Python / Node.js",
      patterns: ["modulenotfounderror","module not found","cannot find module","no module named","err_module_not_found"],
      steps: [
        "Install the missing package: `pip install <module>` or `npm install <package>`.",
        "Confirm you're in the correct virtual environment.",
        "Check `package.json` or `requirements.txt` for the dependency.",
        "Delete `node_modules` and reinstall: `rd /s /q node_modules && npm install` (Windows).",
        "For TypeScript, install type defs: `npm install @types/<package> --save-dev`."
      ]
    },
    {
      title: "SyntaxError — Unexpected Token",
      category: "JavaScript / Python",
      patterns: ["syntaxerror","syntax error","unexpected token","unexpected end of input"],
      steps: [
        "Check the line number in the stack trace for a missing bracket, comma, or quote.",
        "Ensure all `{}`, `[]`, `()` are balanced throughout the file.",
        "Look for trailing commas in JSON files (not allowed in JSON).",
        "Run a linter: `eslint .` (JS) or `pylint file.py` (Python).",
        "Use Prettier (https://prettier.io/playground/) to reveal structure issues."
      ]
    },
    {
      title: "CORS Policy Blocked",
      category: "Browser / HTTP",
      patterns: ["cors","cross-origin","access-control-allow-origin","has been blocked by cors policy"],
      steps: [
        "In Express: `npm install cors` then `app.use(require('cors')())`.",
        "For specific origins: `app.use(cors({ origin: 'http://localhost:3000' }))`.",
        "In Django: install `django-cors-headers` and set `CORS_ALLOWED_ORIGINS`.",
        "Never use wildcard `*` in production with credentials.",
        "For dev only, use a browser CORS extension or a proxy."
      ]
    },
    {
      title: "HTTP 500 — Internal Server Error",
      category: "HTTP / Backend",
      patterns: ["500 internal server error","internal server error","http 500"],
      steps: [
        "Check server logs immediately for the real error message.",
        "Look for unhandled exceptions or rejected promises in your code.",
        "Verify database connection and `.env` credentials are correct.",
        "Check available disk space on the server.",
        "Roll back the last deployment if the error started after a release."
      ]
    },
    {
      title: "Python KeyError",
      category: "Python",
      patterns: ["keyerror","key error","key not found in dict"],
      steps: [
        "Use `.get()`: `value = d.get('key', default)`.",
        "Check existence: `if 'key' in my_dict`.",
        "Print keys: `print(list(my_dict.keys()))`.",
        "Verify API/JSON response schema hasn't changed.",
        "Use `collections.defaultdict` for auto-default keys."
      ]
    },
    {
      title: "Segmentation Fault",
      category: "C / C++ / System",
      patterns: ["segmentation fault","segfault","core dumped","signal 11","sigsegv"],
      steps: [
        "Compile with AddressSanitizer: `gcc -g -fsanitize=address -o prog file.c`.",
        "Run with Valgrind: `valgrind --leak-check=full ./program`.",
        "Check every pointer for NULL before dereferencing.",
        "Ensure array indices stay within allocated bounds.",
        "Use GDB to inspect the crash: `gdb ./program core`."
      ]
    },
    {
      title: "OutOfMemoryError / Heap Space",
      category: "Java / JVM",
      patterns: ["outofmemoryerror","java heap space","out of memory","heap space","gc overhead limit exceeded"],
      steps: [
        "Increase heap: add `-Xms512m -Xmx2g` to your Java startup command.",
        "Profile memory with VisualVM or JProfiler.",
        "Look for large collections never cleared, or listeners never removed.",
        "Use try-with-resources to close streams and connections properly.",
        "In Docker/K8s, check container memory limits."
      ]
    },
    {
      title: "Git Merge Conflict",
      category: "Git / Version Control",
      patterns: ["merge conflict","automatic merge failed","<<<<<<","both modified"],
      steps: [
        "Run `git status` to see all conflicting files.",
        "Open each file and look for `<<<<<<<`, `=======`, `>>>>>>>` markers.",
        "Edit files to keep the correct code and remove all markers.",
        "Stage resolved files: `git add <file>`.",
        "Complete the merge: `git commit`."
      ]
    },
    {
      title: "SSL Certificate Error",
      category: "Network / Security",
      patterns: ["ssl certificate","certificate verify failed","self signed certificate","certificate has expired","err_cert"],
      steps: [
        "Check expiry: `openssl s_client -connect domain.com:443 | openssl x509 -noout -dates`.",
        "Renew with Let's Encrypt: `sudo certbot renew`.",
        "For Python: `pip install --upgrade certifi`.",
        "For local dev only: `requests.get(url, verify=False)` with a warning comment.",
        "Add self-signed certs to your system's trusted CA store."
      ]
    },
    {
      title: "Docker Container Fails to Start",
      category: "Docker / DevOps",
      patterns: ["docker","container exited","exited with code","oci runtime"],
      steps: [
        "Check container logs: `docker logs <container_name>`.",
        "Inspect exit code via `docker ps -a` (137=OOM, 127=command not found).",
        "Rebuild the image: `docker build --no-cache -t myimage .`.",
        "Debug interactively: `docker run -it --entrypoint /bin/sh myimage`.",
        "Check port conflicts: `docker ps`."
      ]
    }
  ];

  // Insert all errors one by one WITHOUT using transaction wrapper
  // (avoids nested transaction issues with sql.js)
  for (const err of errors) {
    const { lastInsertRowid: errorId } = db.run(
      "INSERT INTO errors (title, category) VALUES (?, ?)",
      [err.title, err.category]
    );
    for (const p of err.patterns) {
      db.run("INSERT INTO patterns (error_id, pattern) VALUES (?, ?)", [errorId, p.toLowerCase()]);
    }
    err.steps.forEach((s, i) => {
      db.run("INSERT INTO resolution_steps (error_id, step_order, step_text) VALUES (?, ?, ?)", [errorId, i + 1, s]);
    });
  }
  db.save();
}

module.exports = { initDB };
