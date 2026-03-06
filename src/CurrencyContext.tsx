import React, { createContext, useContext, useState, useEffect } from 'react';

type Currency = 'USD' | 'NTD' | 'RMB' | 'SGD';

interface CurrencyContextType {
  currency: Currency;
  setCurrency: (c: Currency) => Promise<void>;
  formatAmount: (amount: number | string) => string;
  convertAmount: (amount: number, from: string) => number;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

// Mock rates relative to USD
const RATES: Record<Currency, number> = {
  USD: 1,
  NTD: 32.2,
  RMB: 7.24,
  SGD: 1.34
};

const SYMBOLS: Record<Currency, string> = {
  USD: '$',
  NTD: 'NT$',
  RMB: '¥',
  SGD: 'S$'
};

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrencyState] = useState<Currency>('SGD');

  useEffect(() => {
    fetch('/api/v1/users/me')
      .then(res => res.json())
      .then(data => {
        if (data.user?.baseCurrency) {
          setCurrencyState(data.user.baseCurrency as Currency);
        }
      });
  }, []);

  const setCurrency = async (c: Currency) => {
    setCurrencyState(c);
    await fetch('/api/v1/users/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ baseCurrency: c })
    });
  };

  const convertAmount = (amount: number, from: string) => {
    // Convert from source to USD first
    const fromRate = RATES[from as Currency] || 1;
    const amountInUsd = amount / fromRate;
    // Convert from USD to target
    return amountInUsd * RATES[currency];
  };

  const formatAmount = (amount: number | string) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return `${SYMBOLS[currency]}${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, formatAmount, convertAmount }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('useCurrency must be used within CurrencyProvider');
  return context;
};
