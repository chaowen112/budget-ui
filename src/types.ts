import { 
  LayoutDashboard, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Wallet, 
  Target, 
  PieChart, 
  Settings, 
  Plus,
  TrendingUp,
  TrendingDown,
  CreditCard,
  Banknote,
  Briefcase,
  Home,
  Car,
  ShoppingBag,
  Utensils,
  ChevronRight,
  MoreVertical,
  Calendar,
  DollarSign,
  X,
  Menu
} from 'lucide-react';

export const ICONS = {
  Dashboard: LayoutDashboard,
  Income: ArrowUpRight,
  Expense: ArrowDownLeft,
  Assets: Wallet,
  Goals: Target,
  Budgets: PieChart,
  Settings: Settings,
  Plus: Plus,
  TrendingUp: TrendingUp,
  TrendingDown: TrendingDown,
  CreditCard: CreditCard,
  Banknote: Banknote,
  Briefcase: Briefcase,
  Home: Home,
  Car: Car,
  ShoppingBag: ShoppingBag,
  Utensils: Utensils,
  ChevronRight: ChevronRight,
  MoreVertical: MoreVertical,
  Calendar: Calendar,
  DollarSign: DollarSign,
  Close: X,
  Menu: Menu
};

export type TransactionType = 'INCOME' | 'EXPENSE' | 'UNSPECIFIED';

export interface Money {
  amount: string;
  currency: string;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
}

export interface Transaction {
  id: string;
  categoryId: string;
  categoryName: string;
  amount: string;
  currency: string;
  type: TransactionType;
  transactionDate: string;
  description: string;
}

export interface Asset {
  id: string;
  name: string;
  category: string;
  currency: string;
  currentValue: string;
  isLiability: boolean;
}

export interface BudgetStatus {
  budget: {
    id: string;
    categoryName: string;
    amount: string;
  };
  spent: Money;
  remaining: Money;
  percentageUsed: number;
  isOverBudget: boolean;
}

export interface SavingGoal {
  id: string;
  name: string;
  targetAmount: string;
  currentAmount: string;
  currency: string;
  deadline: string;
  periodicTargetAmount?: string;
  periodType?: 'WEEKLY' | 'MONTHLY';
  startDate: string;
}
