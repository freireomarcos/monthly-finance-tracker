export interface ManagementSection {
  slug: string;
  label: string;
}

export const MANAGEMENT_SECTIONS: ManagementSection[] = [
  { slug: 'categories', label: 'Categorias' },
  { slug: 'payment-methods', label: 'Meios de pagamento' },
  { slug: 'templates', label: 'Contas sugeridas' }
];
