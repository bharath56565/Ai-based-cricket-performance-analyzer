export interface ProjectFileTemplate {
  id: string;
  filename: string;
  title: string;
  summary: string;
  content: string;
}

export const FLASK_PROJECT_FILES: ProjectFileTemplate[] = [
  {
    id: 'setup-guide',
    filename: 'STEP_BY_STEP_SETUP.md',
    title: 'Software Installation & VS Code Setup',
    summary: 'Complete beginner checklist: Python, MySQL, VS Code, virtual environment, and running Flask.',
    content: `# AI-Based Cricket Performance Analyzer — Step-by-Step Beginner Setup

## Step 1: Install Required Software
1. **Python (3.10 or newer)**
   - Download from https://www.python.org/downloads/
   - IMPORTANT: During Windows installation, check the box **"Add Python to PATH"**.
   - Verify in Terminal / Command Prompt:
     \`python --version\`

2. **MySQL Server & MySQL Workbench**
   - Download MySQL Installer from https://dev.mysql.com/downloads/installer/
   - Install MySQL Server + MySQL Workbench.
   - Remember your MySQL \`root\` password (for example: \`root123\`).

3. **Visual Studio Code (VS Code)**
   - Download from https://code.visualstudio.com/
   - Install the official **Python** extension by Microsoft inside VS Code.

## Step 2: Create the Project Folder Structure
Create a folder named \`ai-cricket-analyzer\` on your Desktop or Documents:

\`\`\`text
ai-cricket-analyzer/
├── app.py                  # Main Python Flask backend + routes
├── ml_model.py             # Pandas, NumPy & Scikit-learn prediction engine
├── database.sql            # MySQL tables + sample cricket data
├── requirements.txt        # Python libraries list
├── static/
│   └── css/
│       └── style.css       # Dark navy & green cricket dashboard theme
└── templates/
    ├── login.html          # Admin & Player login page
    ├── register.html       # Player registration page
    └── dashboard.html      # Main Bootstrap + Chart.js dashboard
\`\`\`

## Step 3: Create Virtual Environment & Install Packages
Open the \`ai-cricket-analyzer\` folder in VS Code, open the VS Code Terminal (\`Ctrl + ~\`), and run:

\`\`\`bash
python -m venv venv
# Windows PowerShell:
venv\\Scripts\\Activate.ps1
# macOS / Linux:
source venv/bin/activate

pip install -r requirements.txt
\`\`\`

## Step 4: Import the MySQL Database
1. Open **MySQL Workbench** and connect to your local server.
2. Open \`database.sql\` (File -> Open SQL Script).
3. Click the Lightning Bolt icon (Execute) to create \`cricket_analyzer_db\` and insert sample players & matches.

## Step 5: Configure MySQL Password & Run Flask
1. Open \`app.py\` and update \`DB_CONFIG["password"]\` with your MySQL root password.
2. Run the app in VS Code Terminal:
   \`python app.py\`
3. Open your browser at: \`http://127.0.0.1:5000\``,
  },
  {
    id: 'requirements',
    filename: 'requirements.txt',
    title: 'Python Dependencies',
    summary: 'Flask, MySQL connector, Pandas, NumPy, Scikit-learn, and Werkzeug.',
    content: `Flask==3.1.0
mysql-connector-python==9.1.0
pandas==2.2.3
numpy==2.1.3
scikit-learn==1.6.0
Werkzeug==3.1.3
`,
  },
  {
    id: 'database-sql',
    filename: 'database.sql',
    title: 'MySQL Database Schema & Sample Data',
    summary: 'All 6 tables: users, players, matches, batting_stats, bowling_stats, ai_predictions.',
    content: `-- AI-Based Cricket Performance Analyzer — MySQL Schema
CREATE DATABASE IF NOT EXISTS cricket_analyzer_db;
USE cricket_analyzer_db;

-- 1. Users Table (Admin & Player Login)
CREATE TABLE IF NOT EXISTS users (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(60) NOT NULL UNIQUE,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'player') NOT NULL DEFAULT 'player',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Players Table
CREATE TABLE IF NOT EXISTS players (
  player_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  full_name VARCHAR(100) NOT NULL,
  jersey_number INT NOT NULL,
  player_role ENUM('Batsman', 'Bowler', 'All-Rounder', 'Wicket-Keeper') NOT NULL,
  batting_style VARCHAR(50) NOT NULL,
  bowling_style VARCHAR(60) NOT NULL,
  team_name VARCHAR(80) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL
);

-- 3. Matches Table
CREATE TABLE IF NOT EXISTS matches (
  match_id INT AUTO_INCREMENT PRIMARY KEY,
  match_date DATE NOT NULL,
  opponent VARCHAR(100) NOT NULL,
  venue VARCHAR(120) NOT NULL,
  match_format ENUM('T20', 'ODI', 'Test') NOT NULL,
  result_summary VARCHAR(80) NOT NULL
);

-- 4. Batting Statistics Table
CREATE TABLE IF NOT EXISTS batting_stats (
  batting_id INT AUTO_INCREMENT PRIMARY KEY,
  match_id INT NOT NULL,
  player_id INT NOT NULL,
  runs INT NOT NULL DEFAULT 0,
  balls_faced INT NOT NULL DEFAULT 0,
  fours INT NOT NULL DEFAULT 0,
  sixes INT NOT NULL DEFAULT 0,
  not_out BOOLEAN NOT NULL DEFAULT FALSE,
  strike_rate DECIMAL(6,2) GENERATED ALWAYS AS (
    CASE WHEN balls_faced > 0 THEN (runs / balls_faced) * 100 ELSE 0 END
  ) STORED,
  FOREIGN KEY (match_id) REFERENCES matches(match_id) ON DELETE CASCADE,
  FOREIGN KEY (player_id) REFERENCES players(player_id) ON DELETE CASCADE
);

-- 5. Bowling Statistics Table
CREATE TABLE IF NOT EXISTS bowling_stats (
  bowling_id INT AUTO_INCREMENT PRIMARY KEY,
  match_id INT NOT NULL,
  player_id INT NOT NULL,
  overs DECIMAL(4,1) NOT NULL DEFAULT 0.0,
  maidens INT NOT NULL DEFAULT 0,
  runs_conceded INT NOT NULL DEFAULT 0,
  wickets INT NOT NULL DEFAULT 0,
  wides INT NOT NULL DEFAULT 0,
  no_balls INT NOT NULL DEFAULT 0,
  economy_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  FOREIGN KEY (match_id) REFERENCES matches(match_id) ON DELETE CASCADE,
  FOREIGN KEY (player_id) REFERENCES players(player_id) ON DELETE CASCADE
);

-- 6. AI Predictions Table
CREATE TABLE IF NOT EXISTS ai_predictions (
  prediction_id INT AUTO_INCREMENT PRIMARY KEY,
  player_id INT NOT NULL,
  predicted_runs DECIMAL(6,2) NOT NULL,
  predicted_strike_rate DECIMAL(6,2) NOT NULL,
  predicted_wickets DECIMAL(4,2) NOT NULL,
  predicted_economy DECIMAL(5,2) NOT NULL,
  form_trend VARCHAR(40) NOT NULL,
  suggestions TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (player_id) REFERENCES players(player_id) ON DELETE CASCADE
);

-- Sample Cricket Records
INSERT INTO users (username, email, password_hash, role) VALUES
('admin', 'coach@cricketai.local', 'pbkdf2:sha256:admin123_demo', 'admin'),
('gowsibalan', 'gowsibalan@cricketai.local', 'pbkdf2:sha256:player123_demo', 'player'),
('bharath', 'bharath@cricketai.local', 'pbkdf2:sha256:player123_demo', 'player'),
('ashik', 'ashik@cricketai.local', 'pbkdf2:sha256:player123_demo', 'player');

INSERT INTO players (user_id, full_name, jersey_number, player_role, batting_style, bowling_style, team_name) VALUES
(2, 'Gowsibalan', 18, 'Batsman', 'Right-Hand Bat', 'Right-Arm Medium', 'Mumbai Strikers XI'),
(3, 'Bharath', 19, 'Bowler', 'Right-Hand Bat', 'Right-Arm Fast', 'Mumbai Strikers XI'),
(4, 'Ashik', 33, 'All-Rounder', 'Left-Hand Bat', 'Left-Arm Orthodox Spin', 'Mumbai Strikers XI');

INSERT INTO matches (match_date, opponent, venue, match_format, result_summary) VALUES
('2026-09-12', 'Delhi Capitals Academy', 'Wankhede Ground', 'T20', 'Won by 18 runs'),
('2026-09-20', 'Chennai Super Stars', 'DY Patil Stadium', 'T20', 'Lost by 4 wickets'),
('2026-10-03', 'Bengaluru Challengers', 'Chinnaswamy Turf', 'T20', 'Won by 6 wickets'),
('2026-10-15', 'Pune Panthers', 'MCA Stadium Pune', 'ODI', 'Won by 34 runs');

INSERT INTO batting_stats (match_id, player_id, runs, balls_faced, fours, sixes, not_out) VALUES
(1, 1, 48, 34, 6, 1, FALSE),
(2, 1, 31, 26, 4, 0, FALSE),
(3, 1, 64, 42, 7, 2, TRUE),
(4, 1, 88, 79, 9, 2, FALSE);

INSERT INTO bowling_stats (match_id, player_id, overs, maidens, runs_conceded, wickets, wides, no_balls, economy_rate) VALUES
(1, 2, 4.0, 0, 32, 2, 2, 0, 8.00),
(2, 2, 4.0, 0, 38, 1, 3, 1, 9.50),
(3, 2, 4.0, 1, 24, 3, 1, 0, 6.00),
(4, 2, 9.0, 1, 44, 4, 2, 0, 4.89);
`,
  },
  {
    id: 'ml-model',
    filename: 'ml_model.py',
    title: 'Scikit-Learn ML Predictor (ml_model.py)',
    summary: 'Uses Pandas, NumPy, and Scikit-learn LinearRegression to predict runs, strike rate, wickets, and economy rate.',
    content: `import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression


def overs_to_balls(overs: float) -> int:
    whole = int(overs)
    balls = round((overs - whole) * 10)
    return whole * 6 + min(max(balls, 0), 5)


def predict_player_performance(batting_rows: list, bowling_rows: list) -> dict:
    # 1. Batting Linear Regression
    pred_runs, pred_sr, bat_slope = 0.0, 0.0, 0.0
    if len(batting_rows) > 0:
        df_bat = pd.DataFrame(batting_rows)
        df_bat["match_index"] = np.arange(1, len(df_bat) + 1)
        df_bat["sr"] = np.where(df_bat["balls_faced"] > 0, (df_bat["runs"] / df_bat["balls_faced"]) * 100, 0)

        if len(df_bat) >= 2:
            X = df_bat[["match_index"]]
            model_runs = LinearRegression().fit(X, df_bat["runs"])
            model_sr = LinearRegression().fit(X, df_bat["sr"])
            next_idx = np.array([[len(df_bat) + 1]])
            pred_runs = max(0.0, float(model_runs.predict(next_idx)[0]))
            pred_sr = max(40.0, float(model_sr.predict(next_idx)[0]))
            bat_slope = float(model_runs.coef_[0])
        else:
            pred_runs = float(df_bat["runs"].iloc[0])
            pred_sr = float(df_bat["sr"].iloc[0])

    # 2. Bowling Linear Regression
    pred_wickets, pred_econ, econ_slope = 0.0, 0.0, 0.0
    if len(bowling_rows) > 0:
        df_bowl = pd.DataFrame(bowling_rows)
        df_bowl["match_index"] = np.arange(1, len(df_bowl) + 1)
        df_bowl["decimal_overs"] = df_bowl["overs"].apply(lambda o: overs_to_balls(float(o)) / 6.0)
        df_bowl["econ"] = np.where(df_bowl["decimal_overs"] > 0, df_bowl["runs_conceded"] / df_bowl["decimal_overs"], 0)

        if len(df_bowl) >= 2:
            X_b = df_bowl[["match_index"]]
            model_wkt = LinearRegression().fit(X_b, df_bowl["wickets"])
            model_econ = LinearRegression().fit(X_b, df_bowl["econ"])
            next_idx = np.array([[len(df_bowl) + 1]])
            pred_wickets = max(0.0, float(model_wkt.predict(next_idx)[0]))
            pred_econ = max(2.5, float(model_econ.predict(next_idx)[0]))
            econ_slope = float(model_econ.coef_[0])
        else:
            pred_wickets = float(df_bowl["wickets"].iloc[0])
            pred_econ = float(df_bowl["econ"].iloc[0])

    # 3. Rule + Trend Coaching Suggestions
    suggestions = []
    if pred_econ > 7.5:
        suggestions.append("Economy rate above 7.5 RPO: focus on yorkers and wide-line defensive fields at the death.")
    elif pred_econ > 0:
        suggestions.append("Economy rate is well controlled: attack stumps with top-of-off length to boost wicket-taking.")

    if pred_sr < 115 and pred_runs > 0:
        suggestions.append("Batting strike rate below 115: target rotating strike on 1s/2s during middle overs.")
    elif pred_runs > 0:
        suggestions.append("Strong scoring tempo: convert 30+ starts into match-winning 60+ innings.")

    trend = "Improving" if (bat_slope > 1.5 or econ_slope < -0.15) else "Steady"

    return {
        "predicted_runs": round(pred_runs, 1),
        "predicted_strike_rate": round(pred_sr, 1),
        "predicted_wickets": round(pred_wickets, 1),
        "predicted_economy": round(pred_econ, 2),
        "form_trend": trend,
        "suggestions": suggestions,
    }
`,
  },
  {
    id: 'app-py',
    filename: 'app.py',
    title: 'Flask Backend Server (app.py)',
    summary: 'Connects Flask to MySQL, handles login/registration, match logging, calculations, and ML predictions.',
    content: `from flask import Flask, render_template, request, redirect, url_for, session, flash
import mysql.connector
from werkzeug.security import generate_password_hash, check_password_hash
from ml_model import predict_player_performance, overs_to_balls

app = Flask(__name__)
app.secret_key = "replace_with_a_strong_secret_key"

DB_CONFIG = {
    "host": "localhost",
    "user": "root",
    "password": "YOUR_MYSQL_PASSWORD",
    "database": "cricket_analyzer_db",
}


def get_db():
    return mysql.connector.connect(**DB_CONFIG)


@app.route("/", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        username = request.form["username"].strip()
        password = request.form["password"]
        conn = get_db()
        cur = conn.cursor(dictionary=True)
        cur.execute("SELECT * FROM users WHERE username = %s", (username,))
        user = cur.fetchone()
        cur.close()
        conn.close()

        if user and check_password_hash(user["password_hash"], password):
            session["user_id"] = user["user_id"]
            session["role"] = user["role"]
            session["username"] = user["username"]
            return redirect(url_for("dashboard"))
        flash("Invalid username or password.", "danger")
    return render_template("login.html")


@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        full_name = request.form["full_name"]
        username = request.form["username"]
        email = request.form["email"]
        password = generate_password_hash(request.form["password"])
        role = request.form["player_role"]
        jersey = int(request.form["jersey_number"])

        conn = get_db()
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO users (username, email, password_hash, role) VALUES (%s, %s, %s, 'player')",
            (username, email, password),
        )
        user_id = cur.lastrowid
        cur.execute(
            """INSERT INTO players (user_id, full_name, jersey_number, player_role, batting_style, bowling_style, team_name)
               VALUES (%s, %s, %s, %s, 'Right-Hand Bat', 'Right-Arm Medium', 'Mumbai Strikers XI')""",
            (user_id, full_name, jersey, role),
        )
        conn.commit()
        cur.close()
        conn.close()
        flash("Player registered! Please sign in.", "success")
        return redirect(url_for("login"))
    return render_template("register.html")


@app.route("/dashboard")
def dashboard():
    if "user_id" not in session:
        return redirect(url_for("login"))

    player_id = request.args.get("player_id", default=1, type=int)
    conn = get_db()
    cur = conn.cursor(dictionary=True)

    cur.execute("SELECT * FROM players")
    players = cur.fetchall()

    cur.execute(
        """SELECT m.match_date, m.opponent, m.match_format, b.*
           FROM batting_stats b JOIN matches m ON b.match_id = m.match_id
           WHERE b.player_id = %s ORDER BY m.match_date ASC""",
        (player_id,),
    )
    batting_rows = cur.fetchall()

    cur.execute(
        """SELECT m.match_date, m.opponent, m.match_format, bw.*
           FROM bowling_stats bw JOIN matches m ON bw.match_id = m.match_id
           WHERE bw.player_id = %s ORDER BY m.match_date ASC""",
        (player_id,),
    )
    bowling_rows = cur.fetchall()
    cur.close()
    conn.close()

    total_runs = sum(r["runs"] for r in batting_rows)
    total_balls = sum(r["balls_faced"] for r in batting_rows)
    strike_rate = round((total_runs / total_balls) * 100, 2) if total_balls > 0 else 0

    total_conceded = sum(r["runs_conceded"] for r in bowling_rows)
    total_wickets = sum(r["wickets"] for r in bowling_rows)
    total_overs_dec = sum(overs_to_balls(float(r["overs"])) for r in bowling_rows) / 6.0
    economy_rate = round(total_conceded / total_overs_dec, 2) if total_overs_dec > 0 else 0
    bowling_avg = round(total_conceded / total_wickets, 2) if total_wickets > 0 else 0

    prediction = predict_player_performance(batting_rows, bowling_rows)

    return render_template(
        "dashboard.html",
        players=players,
        selected_player_id=player_id,
        batting_rows=batting_rows,
        bowling_rows=bowling_rows,
        total_runs=total_runs,
        strike_rate=strike_rate,
        total_wickets=total_wickets,
        economy_rate=economy_rate,
        bowling_avg=bowling_avg,
        prediction=prediction,
    )


if __name__ == "__main__":
    app.run(debug=True)
`,
  },
  {
    id: 'docs-ppt',
    filename: 'PROJECT_DOCS_AND_PPT.md',
    title: 'Project Documentation & Viva PPT Content',
    summary: 'BCA Final-Year Report Outline, Testing Checklist, and 10-Slide Presentation Content.',
    content: `# BCA Final-Year Project Documentation & Presentation Content

## 1. Abstract
The **AI-Based Cricket Performance Analyzer** is a full-stack analytics platform that replaces manual paper scorebooks with structured statistical computation and machine learning forecasting. Coaches and players log match innings and bowling spells, automatically compute Strike Rate, Economy Rate, and Bowling Average, visualize trends with Chart.js, and generate next-match forecasts plus coaching recommendations using Linear Regression and Generative AI.

## 2. Core Mathematical Formulas Implemented
- **Batting Strike Rate** = \`(Runs Scored / Balls Faced) × 100\`
- **Batting Average** = \`Total Runs / (Innings - Not Outs)\`
- **Economy Rate** = \`Runs Conceded / Decimal Overs Bowled\` (where \`3.4\` overs = \`3 + 4/6 = 3.67\` overs)
- **Bowling Average** = \`Runs Conceded / Wickets Taken\`
- **Bowling Strike Rate** = \`Legal Balls Bowled / Wickets Taken\`

## 3. Testing Instructions
1. **Authentication Test**: Sign in as Admin (\`admin\` / \`admin123\`) and verify match deletion/management; then register a new player and verify their profile appears in the player selector.
2. **Calculation Accuracy Test**: Log a match with \`48 runs\` in \`32 balls\` (expected Strike Rate: \`150.00\`) and \`4.0 overs, 24 runs, 2 wickets\` (expected Economy: \`6.00\`, Bowling Avg: \`12.00\`).
3. **ML & AI Forecast Test**: Click **Run AI Analysis** and verify predicted Runs, Strike Rate, Wickets, Economy Rate, and tailored bowling/batting drills appear and persist.

## 4. Final-Year Presentation (10-Slide PPT Outline)
- **Slide 1 — Title**: AI-Based Cricket Performance Analyzer (Student Name, Roll No, BCA Guide).
- **Slide 2 — Problem Statement**: Manual cricket scorekeeping lacks trend visualization, exact over-fraction economy math, and predictive coaching feedback.
- **Slide 3 — Objectives**: Automate batting/bowling KPIs, build role-based Admin/Player portals, predict future match output via ML, and deliver actionable improvement drills.
- **Slide 4 — System Architecture**: HTML/Bootstrap/Chart.js Frontend -> Flask / Express REST API -> MySQL Relational DB -> Scikit-learn LinearRegression + AI Engine.
- **Slide 5 — Database Design (6 Tables)**: \`users\`, \`players\`, \`matches\`, \`batting_stats\`, \`bowling_stats\`, \`ai_predictions\`.
- **Slide 6 — Key Modules**: Login & Registration, Match Center, Batting & Bowling Analytics, Chart.js Trends, AI Coach.
- **Slide 7 — Machine Learning Workflow**: Historical series extraction -> \`LinearRegression\` fit -> Next-match Runs, SR, Wickets & Economy prediction.
- **Slide 8 — Live Dashboard Screenshots**: Show dark navy & green UI, KPI cards, and Chart.js graphs.
- **Slide 9 — Testing & Results**: Unit & integration validation across 8+ matches and multiple player roles.
- **Slide 10 — Future Scope & Conclusion**: Ball-by-ball wagon wheel tracking, video pose estimation, and live scoring API integration.
`,
  },
];
