import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import Database from "better-sqlite3";
import { v4 as uuidv4 } from "uuid";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database(":memory:");

// Initialize Mock Database
db.exec(`
  CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE,
    name TEXT,
    baseCurrency TEXT DEFAULT 'SGD',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE categories (
    id TEXT PRIMARY KEY,
    name TEXT,
    type TEXT, -- EXPENSE, INCOME
    icon TEXT,
    isSystem BOOLEAN DEFAULT 0,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE assets (
    id TEXT PRIMARY KEY,
    name TEXT,
    category TEXT,
    currency TEXT,
    currentValue TEXT,
    isLiability BOOLEAN DEFAULT 0,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE transactions (
    id TEXT PRIMARY KEY,
    categoryId TEXT,
    amount TEXT,
    currency TEXT,
    type TEXT,
    transactionDate DATETIME,
    description TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(categoryId) REFERENCES categories(id)
  );

  CREATE TABLE budgets (
    id TEXT PRIMARY KEY,
    categoryId TEXT,
    amount TEXT,
    currency TEXT,
    periodType TEXT,
    startDate DATETIME,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(categoryId) REFERENCES categories(id)
  );

  CREATE TABLE saving_goals (
    id TEXT PRIMARY KEY,
    name TEXT,
    targetAmount TEXT,
    currentAmount TEXT,
    currency TEXT,
    deadline DATETIME,
    periodicTargetAmount TEXT,
    periodType TEXT,
    startDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed Data
const userId = uuidv4();
db.prepare("INSERT INTO users (id, email, name, baseCurrency) VALUES (?, ?, ?, ?)").run(
  userId,
  "user@example.com",
  "Demo User",
  "SGD"
);

const catIds = {
  food: uuidv4(),
  rent: uuidv4(),
  salary: uuidv4(),
  transport: uuidv4(),
  shopping: uuidv4(),
};

db.prepare("INSERT INTO categories (id, name, type, icon, isSystem) VALUES (?, ?, ?, ?, ?)").run(catIds.food, "Food", "EXPENSE", "Utensils", 1);
db.prepare("INSERT INTO categories (id, name, type, icon, isSystem) VALUES (?, ?, ?, ?, ?)").run(catIds.rent, "Rent", "EXPENSE", "Home", 1);
db.prepare("INSERT INTO categories (id, name, type, icon, isSystem) VALUES (?, ?, ?, ?, ?)").run(catIds.salary, "Salary", "INCOME", "Briefcase", 1);
db.prepare("INSERT INTO categories (id, name, type, icon, isSystem) VALUES (?, ?, ?, ?, ?)").run(catIds.transport, "Transport", "EXPENSE", "Car", 1);
db.prepare("INSERT INTO categories (id, name, type, icon, isSystem) VALUES (?, ?, ?, ?, ?)").run(catIds.shopping, "Shopping", "EXPENSE", "ShoppingBag", 1);

// Add some transactions
db.prepare("INSERT INTO transactions (id, categoryId, amount, currency, type, transactionDate, description) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
  uuidv4(), catIds.salary, "5000", "USD", "INCOME", "2024-03-01", "Monthly Salary"
);
db.prepare("INSERT INTO transactions (id, categoryId, amount, currency, type, transactionDate, description) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
  uuidv4(), catIds.rent, "1500", "USD", "EXPENSE", "2024-03-02", "March Rent"
);
db.prepare("INSERT INTO transactions (id, categoryId, amount, currency, type, transactionDate, description) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
  uuidv4(), catIds.food, "50", "USD", "EXPENSE", "2024-03-03", "Dinner with friends"
);

// Add some assets
db.prepare("INSERT INTO assets (id, name, category, currency, currentValue, isLiability) VALUES (?, ?, ?, ?, ?, ?)").run(
  uuidv4(), "Main Bank Account", "BANK", "USD", "12500", 0
);
db.prepare("INSERT INTO assets (id, name, category, currency, currentValue, isLiability) VALUES (?, ?, ?, ?, ?, ?)").run(
  uuidv4(), "Credit Card", "LIABILITY", "USD", "450", 1
);

// Add a budget
db.prepare("INSERT INTO budgets (id, categoryId, amount, currency, periodType, startDate) VALUES (?, ?, ?, ?, ?, ?)").run(
  uuidv4(), catIds.food, "500", "USD", "MONTHLY", "2024-03-01"
);

// Add a goal
db.prepare("INSERT INTO saving_goals (id, name, targetAmount, currentAmount, currency, deadline, startDate) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
  uuidv4(), "New Laptop", "2500", "1200", "USD", "2026-12-31", "2026-01-01"
);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Global error handler for JSON responses
  const asyncHandler = (fn: any) => (req: any, res: any, next: any) => {
    return Promise.resolve(fn(req, res, next)).catch(next);
  };

  // API Routes
  app.get("/api/v1/users/me", (req, res) => {
    const user = db.prepare("SELECT * FROM users LIMIT 1").get();
    res.json({ user });
  });

  app.patch("/api/v1/users/me", (req, res) => {
    const { baseCurrency } = req.body;
    db.prepare("UPDATE users SET baseCurrency = ?").run(baseCurrency);
    const user = db.prepare("SELECT * FROM users LIMIT 1").get();
    res.json({ user });
  });

  app.get("/api/v1/transactions", (req, res) => {
    const transactions = db.prepare(`
      SELECT t.*, c.name as categoryName 
      FROM transactions t 
      JOIN categories c ON t.categoryId = c.id 
      ORDER BY transactionDate DESC
    `).all();
    res.json({ transactions });
  });

  app.post("/api/v1/transactions", (req, res) => {
    const { categoryId, amount, type, transactionDate, description } = req.body;
    const id = uuidv4();
    db.prepare("INSERT INTO transactions (id, categoryId, amount, currency, type, transactionDate, description) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
      id, categoryId, amount.amount, amount.currency, type, transactionDate, description
    );
    const transaction = db.prepare("SELECT * FROM transactions WHERE id = ?").get(id);
    res.json({ transaction });
  });

  app.get("/api/v1/assets", (req, res) => {
    try {
      const assets = db.prepare("SELECT * FROM assets").all();
      const totalAssetsValue = assets.filter(a => !a.isLiability).reduce((sum, a) => sum + (parseFloat(a.currentValue) || 0), 0);
      const totalLiabilitiesValue = assets.filter(a => a.isLiability).reduce((sum, a) => sum + (parseFloat(a.currentValue) || 0), 0);
      res.json({ 
        assets, 
        totalAssetsValue: totalAssetsValue.toString(), 
        totalLiabilitiesValue: totalLiabilitiesValue.toString(),
        netWorth: (totalAssetsValue - totalLiabilitiesValue).toString(),
        baseCurrency: "USD"
      });
    } catch (error: any) {
      console.error("Error in assets:", error);
      res.status(500).json({ error: "Internal Server Error", message: error.message });
    }
  });

  app.get("/api/v1/categories", (req, res) => {
    const categories = db.prepare("SELECT * FROM categories").all();
    res.json({ categories });
  });

  app.post("/api/v1/categories", (req, res) => {
    const { name, type, icon } = req.body;
    const id = uuidv4();
    db.prepare("INSERT INTO categories (id, name, type, icon) VALUES (?, ?, ?, ?)").run(
      id, name, type, icon || "Tag"
    );
    const category = db.prepare("SELECT * FROM categories WHERE id = ?").get(id);
    res.json({ category });
  });

  app.post("/api/v1/assets", (req, res) => {
    const { name, category, currency, currentValue, isLiability } = req.body;
    const id = uuidv4();
    db.prepare("INSERT INTO assets (id, name, category, currency, currentValue, isLiability) VALUES (?, ?, ?, ?, ?, ?)").run(
      id, name, category, currency, currentValue, isLiability ? 1 : 0
    );
    const asset = db.prepare("SELECT * FROM assets WHERE id = ?").get(id);
    res.json({ asset });
  });

  app.patch("/api/v1/assets/:id", (req, res) => {
    const { id } = req.params;
    const { name, category, currency, currentValue, isLiability } = req.body;
    db.prepare(`
      UPDATE assets 
      SET name = ?, category = ?, currency = ?, currentValue = ?, isLiability = ?
      WHERE id = ?
    `).run(name, category, currency, currentValue, isLiability ? 1 : 0, id);
    const asset = db.prepare("SELECT * FROM assets WHERE id = ?").get(id);
    res.json({ asset });
  });

  app.delete("/api/v1/assets/:id", (req, res) => {
    const { id } = req.params;
    db.prepare("DELETE FROM assets WHERE id = ?").run(id);
    res.json({ success: true });
  });

  app.post("/api/v1/budgets", (req, res) => {
    const { categoryId, amount, periodType, startDate } = req.body;
    const id = uuidv4();
    db.prepare("INSERT INTO budgets (id, categoryId, amount, currency, periodType, startDate) VALUES (?, ?, ?, ?, ?, ?)").run(
      id, categoryId, amount.amount, amount.currency, periodType, startDate
    );
    const budget = db.prepare("SELECT * FROM budgets WHERE id = ?").get(id);
    res.json({ budget });
  });

  app.get("/api/v1/goals", (req, res) => {
    const goals = db.prepare("SELECT * FROM saving_goals").all();
    res.json({ goals });
  });

  app.post("/api/v1/goals", (req, res) => {
    const { name, targetAmount, currentAmount, currency, deadline, notes, periodicTargetAmount, periodType } = req.body;
    const id = uuidv4();
    db.prepare(`
      INSERT INTO saving_goals (id, name, targetAmount, currentAmount, currency, deadline, notes, periodicTargetAmount, periodType, startDate) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, name, targetAmount, currentAmount || "0", currency, deadline, notes, periodicTargetAmount || null, periodType || null, new Date().toISOString()
    );
    const goal = db.prepare("SELECT * FROM saving_goals WHERE id = ?").get(id);
    res.json({ goal });
  });

  app.get("/api/v1/budgets/status", (req, res) => {
    try {
      const budgets = db.prepare(`
        SELECT b.*, c.name as categoryName 
        FROM budgets b 
        JOIN categories c ON b.categoryId = c.id
      `).all();
      
      const statuses = budgets.map(b => {
        const spentRow = db.prepare(`
          SELECT SUM(CAST(amount AS REAL)) as total 
          FROM transactions 
          WHERE categoryId = ? AND type = 'EXPENSE'
        `).get(b.categoryId) as { total: number | null } | undefined;
        const spent = spentRow?.total || 0;
        const amount = parseFloat(b.amount);
        return {
          budget: b,
          spent: { amount: spent.toString(), currency: b.currency },
          remaining: { amount: (amount - spent).toString(), currency: b.currency },
          percentageUsed: amount > 0 ? (spent / amount) * 100 : 0,
          isOverBudget: spent > amount
        };
      });

      res.json({ 
        statuses,
        totalBudgeted: { amount: budgets.reduce((sum, b) => sum + parseFloat(b.amount), 0).toString(), currency: "USD" },
        totalSpent: { amount: statuses.reduce((sum, s) => sum + parseFloat(s.spent.amount), 0).toString(), currency: "USD" }
      });
    } catch (error: any) {
      console.error("Error in budgets/status:", error);
      res.status(500).json({ error: "Internal Server Error", message: error.message });
    }
  });

  app.get("/api/v1/reports/monthly", (req, res) => {
    try {
      const incomeRow = db.prepare("SELECT SUM(CAST(amount AS REAL)) as total FROM transactions WHERE type = 'INCOME'").get() as { total: number | null } | undefined;
      const income = incomeRow?.total || 0;
      
      const expenseRow = db.prepare("SELECT SUM(CAST(amount AS REAL)) as total FROM transactions WHERE type = 'EXPENSE'").get() as { total: number | null } | undefined;
      const expenses = expenseRow?.total || 0;
      
      const spendingByCategory = db.prepare(`
        SELECT c.id as categoryId, c.name as categoryName, SUM(CAST(t.amount AS REAL)) as amount, COUNT(t.id) as transactionCount
        FROM transactions t
        JOIN categories c ON t.categoryId = c.id
        WHERE t.type = 'EXPENSE'
        GROUP BY c.id
      `).all().map((item: any) => ({
        ...item,
        amount: { amount: item.amount.toString(), currency: "USD" },
        percentage: expenses > 0 ? (item.amount / expenses) * 100 : 0
      }));

      res.json({
        report: {
          month: "2024-03",
          totalIncome: { amount: income.toString(), currency: "USD" },
          totalExpenses: { amount: expenses.toString(), currency: "USD" },
          netSavings: { amount: (income - expenses).toString(), currency: "USD" },
          savingsRate: income > 0 ? ((income - expenses) / income) * 100 : 0,
          spendingByCategory
        }
      });
    } catch (error: any) {
      console.error("Error in reports/monthly:", error);
      res.status(500).json({ error: "Internal Server Error", message: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
