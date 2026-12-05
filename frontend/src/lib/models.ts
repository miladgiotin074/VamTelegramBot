export interface InstallmentPayment {
  id: string;
  amount: number;
  dueDate: string;
  paidAt: string | null;
  status: 'paid' | 'scheduled';
  note: string;
}

export interface InstallmentPlan {
  id: string;
  title: string;
  note: string;
  createdAt: string;
  paidCount: number;
  totalCount: number;
  payments: InstallmentPayment[];
}

export interface ArticleSummary {
  slug: string;
  title: string;
  summary: string;
  category: string;
  tags: string[];
  readMinutes: number;
}

export interface ArticleDetail extends ArticleSummary {
  body: string;
  notice: string;
  updatedAt: string;
}
